import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { PostgresDriver } from 'typeorm/driver/postgres/PostgresDriver.js';
import type { DatabasePool } from './interfaces/database-pool.interface.js';

// Enforced by the client, for a server or network that no longer answers.
const QUERY_TIMEOUT_MS = 3000;

/**
 * Waiting for a connection, either a free one or a new one, is limited
 * separately by connectTimeoutMS of the data source.
 */
@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  async assertReady(): Promise<void> {
    // Not DataSource.query: it cannot set a client timeout for one query, and
    // after one TypeORM would return the stuck connection to the pool.
    // pool.query discards the connection after any error, and handles a
    // disconnect that would otherwise end the process.
    const pool = (this.dataSource.driver as PostgresDriver)
      .master as DatabasePool;

    try {
      await pool.query({
        text: 'SELECT 1',
        query_timeout: QUERY_TIMEOUT_MS,
      });
    } catch (cause) {
      throw new ServiceUnavailableException(undefined, { cause });
    }
  }
}
