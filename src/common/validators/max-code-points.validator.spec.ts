import { describe, expect, it } from 'vitest';
import { hasMaxCodePoints } from './max-code-points.validator.js';

describe('hasMaxCodePoints', () => {
  it.each([
    ['an empty string', '', true],
    ['ASCII below the limit', 'abcd', true],
    ['ASCII at the limit', 'abcde', true],
    ['ASCII above the limit', 'abcdef', false],
    ['non-Latin letters at the limit', 'задач', true],
    ['emoji at the limit', '\u{1F600}'.repeat(5), true],
    ['emoji above the limit', '\u{1F600}'.repeat(6), false],
    ['variation selectors at the limit', `a${'️'.repeat(4)}`, true],
    ['variation selectors above the limit', `a${'️'.repeat(5)}`, false],
    ['text presentation selectors', `a${'︎'.repeat(5)}`, false],
    ['combining marks above the limit', `a${'́'.repeat(5)}`, false],
  ])('checks %s', (_case, value, expected) => {
    expect(hasMaxCodePoints(value, 5)).toBe(expected);
  });

  it.each([undefined, null, 1, true, ['a'], { length: 1 }])(
    'rejects the non-string %j',
    (value) => {
      expect(hasMaxCodePoints(value, 5)).toBe(false);
    },
  );
});
