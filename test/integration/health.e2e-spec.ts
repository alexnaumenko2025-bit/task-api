import { describe, expect, it } from 'vitest';
import { useTestApp } from '../helpers/create-test-app.js';

describe('GET /health', () => {
  const app = useTestApp();

  it('answers 200 without a token while the database is reachable', async () => {
    const response = await app.http.get('/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });
});
