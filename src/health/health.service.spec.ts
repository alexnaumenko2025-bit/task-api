import { ServiceUnavailableException } from '@nestjs/common';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import type { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { HealthService } from './health.service.js';
import type { DatabasePool } from './interfaces/database-pool.interface.js';

type QueryCallback = (error?: Error) => void;

// The installed pg-pool with a stand-in client, so that the test covers its
// real listener and release handling without a server.
class FakeClient extends EventEmitter {
  static outcome: (client: FakeClient, done: QueryCallback) => void;
  _queryable = true;

  connect(callback: QueryCallback): void {
    callback();
  }

  query(_config: unknown, _values: unknown, callback: QueryCallback): void {
    process.nextTick(FakeClient.outcome, this, callback);
  }

  end(callback?: () => void): void {
    callback?.();
  }
}

const { Pool } = createRequire(import.meta.url)('pg') as {
  Pool: new (
    options: object,
  ) => DatabasePool & EventEmitter & { totalCount: number; idleCount: number };
};

function createService() {
  const pool = new Pool({ Client: FakeClient, idleTimeoutMillis: 0 });
  const clients = new Set<FakeClient>();
  const releases: unknown[] = [];
  pool.on('acquire', (client: FakeClient) => clients.add(client));
  pool.on('release', (error: unknown) => releases.push(error));
  // TypeORM listens here too.
  pool.on('error', () => undefined);

  const dataSource = { driver: { master: pool } };
  const service = new HealthService(dataSource as unknown as DataSource);
  return { service, pool, clients, releases };
}

const succeed = (_client: FakeClient, done: QueryCallback) => done();

describe('HealthService', () => {
  it('reuses a healthy connection without piling up listeners', async () => {
    FakeClient.outcome = succeed;
    const { service, pool, clients, releases } = createService();

    await service.assertReady();
    await service.assertReady();

    const [client] = clients;
    expect(clients.size).toBe(1);
    expect(releases).toHaveLength(2);
    expect(pool.idleCount).toBe(1);
    expect(client?.listenerCount('error')).toBe(1);
  });

  it('discards the connection when the query fails or times out', async () => {
    const error = new Error('Query read timeout');
    FakeClient.outcome = (_client, done) => done(error);
    const { service, pool, releases } = createService();

    await expect(service.assertReady()).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(releases).toEqual([error]);
    expect(pool.totalCount).toBe(0);
  });

  it('survives a disconnect during the query and releases once', async () => {
    const error = new Error('Connection terminated unexpectedly');
    // As pg does: the client emits the error, then fails the query.
    FakeClient.outcome = (client, done) => {
      client.emit('error', error);
      done(error);
    };
    const { service, pool, clients, releases } = createService();

    await expect(service.assertReady()).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(releases).toEqual([error]);
    expect(pool.totalCount).toBe(0);
    // A late socket error on the discarded client must stay handled.
    const [client] = clients;
    expect(() => client?.emit('error', error)).not.toThrow();
  });
});
