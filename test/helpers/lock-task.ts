import type { DataSource } from 'typeorm';
import { vi } from 'vitest';
import type { RowLock } from './row-lock.interface.js';

/**
 * Holds a row lock in a transaction of its own, so that a test can make
 * requests overlap instead of hoping that they do.
 */
export async function lockTask(
  dataSource: DataSource,
  id: string,
): Promise<RowLock> {
  const holder = dataSource.createQueryRunner();
  await holder.startTransaction();
  await holder.query('SELECT id FROM tasks WHERE id = $1 FOR UPDATE', [id]);

  return {
    async waitForBlocked(count) {
      await vi.waitFor(
        async () => {
          const rows: unknown = await dataSource.query(
            `SELECT count(*)::int AS blocked FROM pg_stat_activity
             WHERE datname = current_database() AND wait_event_type = 'Lock'`,
          );
          if (JSON.stringify(rows) !== JSON.stringify([{ blocked: count }])) {
            throw new Error(`Still not ${count} blocked statements`);
          }
        },
        { timeout: 3000, interval: 20 },
      );
    },
    async release() {
      if (holder.isReleased) return;
      await holder.commitTransaction();
      await holder.release();
    },
  };
}
