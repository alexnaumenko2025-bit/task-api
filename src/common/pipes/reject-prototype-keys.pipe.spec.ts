import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { RejectPrototypeKeysPipe } from './reject-prototype-keys.pipe.js';

const pipe = new RejectPrototypeKeysPipe();

describe('RejectPrototypeKeysPipe', () => {
  it.each(['constructor', 'toString', 'hasOwnProperty', '__proto__'])(
    'rejects the key %s',
    (key) => {
      const body: unknown = JSON.parse(`{"${key}": 1}`);
      expect(() => pipe.transform(body, { type: 'body' })).toThrow(
        BadRequestException,
      );
    },
  );

  it('passes ordinary keys and other argument types', () => {
    const body = { title: 'constructor' };
    expect(pipe.transform(body, { type: 'body' })).toBe(body);
    expect(pipe.transform('constructor', { type: 'param' })).toBe(
      'constructor',
    );
  });
});
