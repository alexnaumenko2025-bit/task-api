import { describe, expect, it } from 'vitest';
import { useTestApp } from '../helpers/create-test-app.js';

describe('database connections', () => {
  const app = useTestApp();

  it('limits how long a statement of the application may run', async () => {
    expect(await app.tasks.query('SHOW statement_timeout')).toEqual([
      { statement_timeout: '5s' },
    ]);
  });
});
