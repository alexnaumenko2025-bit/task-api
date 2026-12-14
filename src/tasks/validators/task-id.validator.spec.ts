import { describe, expect, it } from 'vitest';
import { isTaskId } from './task-id.validator.js';

describe('isTaskId', () => {
  it.each([
    '1',
    '42',
    String(Number.MAX_SAFE_INTEGER),
    '9007199254740992',
    '9007199254740993',
    '9223372036854775807',
  ])('accepts %j', (value) => {
    expect(isTaskId(value)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['zero', '0'],
    ['negative', '-1'],
    ['plus sign', '+1'],
    ['leading zero', '01'],
    ['only zeros', '00'],
    ['decimal', '1.5'],
    ['trailing decimal', '1.0'],
    ['scientific notation', '1e3'],
    ['hexadecimal', '0x1'],
    ['separator', '1_000'],
    ['leading space', ' 1'],
    ['trailing space', '1 '],
    ['trailing newline', '1\n'],
    ['letters', 'abc'],
    ['trailing letter', '1a'],
    ['non-ASCII digit', '١'],
    ['NUL', '1\u0000'],
    ['bigint overflow', '9223372036854775808'],
    ['19 nines', '9999999999999999999'],
    ['20 digits', '10000000000000000000'],
    ['very long', '1'.repeat(10_000)],
  ])('rejects %s', (_case, value) => {
    expect(isTaskId(value)).toBe(false);
  });
});
