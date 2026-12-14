import { describe, expect, it } from 'vitest';
import { escapeLikePattern } from './escape-like-pattern.js';

describe('escapeLikePattern', () => {
  it.each([
    ['milk', 'milk'],
    ['100%', '100\\%'],
    ['a_b', 'a\\_b'],
    ['a\\b', 'a\\\\b'],
    ['\\%_', '\\\\\\%\\_'],
    ["O'Brien", "O'Brien"],
  ])('escapes %j', (value, expected) => {
    expect(escapeLikePattern(value)).toBe(expected);
  });
});
