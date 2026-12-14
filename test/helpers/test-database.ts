import type { DataSource, QueryRunner } from 'typeorm';

const TEST_HOST = 'db-test';
const TEST_DATABASE = 'task_api_test';
const TEST_USER = 'task_test';

/**
 * Refuses anything but the dedicated test database, judged by the settings.
 * Returns the URL, so that no caller reads it unchecked.
 */
export function assertTestEnvironment(): string {
  const { NODE_ENV, DATABASE_URL } = process.env;
  const url = URL.parse(DATABASE_URL ?? '');

  if (
    NODE_ENV !== 'test' ||
    !url ||
    url.hostname !== TEST_HOST ||
    url.pathname !== `/${TEST_DATABASE}` ||
    url.username !== TEST_USER ||
    // pg lets query parameters such as ?host= override the parts above.
    url.search !== ''
  ) {
    // The URL holds a password, so it is not part of the message.
    throw new Error(
      `Integration tests need NODE_ENV=test and ${TEST_DATABASE} on ${TEST_HOST} as ${TEST_USER}`,
    );
  }

  return url.href;
}

/** Asks the server itself, on the connection that will be used. */
export async function assertTestConnection(
  queryRunner: QueryRunner,
): Promise<void> {
  const rows: unknown = await queryRunner.query(
    'SELECT current_database() AS database, current_user AS "user"',
  );
  const expected = [{ database: TEST_DATABASE, user: TEST_USER }];

  if (JSON.stringify(rows) !== JSON.stringify(expected)) {
    throw new Error('Connected to an unexpected database or user');
  }
}

/** Empties the task table. Checks first, every time. */
export async function resetTasks(dataSource: DataSource): Promise<void> {
  assertTestEnvironment();
  const queryRunner = dataSource.createQueryRunner();
  try {
    await assertTestConnection(queryRunner);
    await queryRunner.query('TRUNCATE TABLE tasks RESTART IDENTITY');
  } finally {
    await queryRunner.release();
  }
}
