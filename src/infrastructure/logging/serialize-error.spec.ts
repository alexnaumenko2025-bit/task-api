import { describe, expect, it } from 'vitest';
import { serializeError } from './serialize-error.js';

describe('serializeError', () => {
  it('keeps the type, code and frames but not the message or extras', () => {
    const error = Object.assign(new TypeError('secret\n    at secret-line'), {
      code: '23505',
      parameters: ['secret'],
    });

    const serialized = serializeError(error);

    expect(serialized).toMatchObject({ type: 'TypeError', code: '23505' });
    expect(JSON.stringify(serialized)).toContain('serialize-error.spec');
    expect(JSON.stringify(serialized)).not.toContain('secret');
  });
});
