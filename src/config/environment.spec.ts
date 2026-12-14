import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './environment.js';

const DATABASE_URL = 'postgresql://user:s3cret@localhost:5432/task_api';

describe('validateEnvironment', () => {
  it('applies defaults and drops unrelated variables', () => {
    expect(validateEnvironment({ DATABASE_URL, HOME: '/root' })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      DATABASE_URL,
    });
  });

  it('converts PORT to a number', () => {
    expect(validateEnvironment({ DATABASE_URL, PORT: '8080' }).PORT).toBe(8080);
  });

  it.each(['0', '65536', 'abc', '', '3000.5'])('rejects PORT=%j', (PORT) => {
    expect(() => validateEnvironment({ DATABASE_URL, PORT })).toThrow(/PORT/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() =>
      validateEnvironment({ DATABASE_URL, NODE_ENV: 'staging' }),
    ).toThrow(/NODE_ENV/);
  });

  it('rejects an unknown LOG_LEVEL', () => {
    expect(() =>
      validateEnvironment({ DATABASE_URL, LOG_LEVEL: 'verbose' }),
    ).toThrow(/LOG_LEVEL/);
  });

  it('requires DATABASE_URL', () => {
    expect(() => validateEnvironment({})).toThrow(/DATABASE_URL/);
  });

  it('accepts a container hostname', () => {
    const url = 'postgres://task_api:task_api@db:5432/task_api';
    expect(validateEnvironment({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it('does not reveal a rejected database URL', () => {
    const url = 'mysql://user:s3cret@localhost/task_api';
    expect(() => validateEnvironment({ DATABASE_URL: url })).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('s3cret'),
      }),
    );
  });
});
