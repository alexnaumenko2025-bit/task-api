import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import type { TestProject } from 'vitest/node';
import { createTypeOrmOptions } from '../../src/database/typeorm-options.js';
import './provided-context.js';
import {
  assertTestConnection,
  assertTestEnvironment,
} from './test-database.js';

async function withTestDatabase(
  url: string,
  run: (dataSource: DataSource) => Promise<void>,
): Promise<void> {
  const dataSource = new DataSource(createTypeOrmOptions(url));
  await dataSource.initialize();
  try {
    await run(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

/** Runs once per test run: migrates the database and creates the keys. */
export default async function setup(project: TestProject) {
  const url = assertTestEnvironment();

  await withTestDatabase(url, async (dataSource) => {
    const queryRunner = dataSource.createQueryRunner();
    try {
      await assertTestConnection(queryRunner);
    } finally {
      await queryRunner.release();
    }
  });

  // The application's own command, on the migrations compiled by nest build.
  execFileSync('npm', ['run', '--silent', 'migration:run'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });

  await withTestDatabase(url, async (dataSource) => {
    // What TypeORM would still have to change to match the entities. Nothing is
    // applied: this only fails if the migrations did not build the schema.
    const pending = await dataSource.driver.createSchemaBuilder().log();
    if (!(await dataSource.query('SELECT 1 FROM migrations')).length) {
      throw new Error('No migration was applied to the test database');
    }
    if (pending.upQueries.length > 0) {
      throw new Error('The test database schema does not match the entities');
    }
  });

  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  const directory = mkdtempSync(join(tmpdir(), 'task-api-test-'));
  const publicKeyPath = join(directory, 'public.pem');
  writeFileSync(publicKeyPath, publicKey);
  project.provide('testKeys', { privateKey, publicKeyPath });

  return () => rmSync(directory, { recursive: true, force: true });
}
