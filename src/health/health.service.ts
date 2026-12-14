import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { PostgresDriver } from 'typeorm/driver/postgres/PostgresDriver.js';
import type { DatabasePool } from './interfaces/database-pool.interface.js';

// PostgreSQL cancels the statement at this point, if it is still responsive.
const STATEMENT_TIMEOUT_MS = 2000;
// The client gives up later, for a server or network that no longer answers.
const QUERY_TIMEOUT_MS = 3000;

// SET LOCAL ends with the transaction, so pooled connections stay unlimited.
const PROBE = `BEGIN; SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}; SELECT 1; COMMIT`;

/**
 * Waiting for a connection, either a free one or a new one, is limited
 * separately by connectTimeoutMS of the data source.
 */
@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  async assertReady(): Promise<void> {
    // DataSource.query cannot set a timeout for one query, so use the pool.
    // pool.query listens for connection errors while the client is checked
    // out, releases it once and discards it after any error. A client taken
    // from the pool by hand has no error listener, and a disconnect would
    // end the process.
    const pool = (this.dataSource.driver as PostgresDriver)
      .master as DatabasePool;

    try {
      await pool.query({ text: PROBE, query_timeout: QUERY_TIMEOUT_MS });
    } catch (cause) {
      throw new ServiceUnavailableException(undefined, { cause });
    }
  }
}
