import { describe, expect, it } from 'vitest';
import { PaginationMetaDto } from './pagination-meta.dto.js';

describe('PaginationMetaDto.from', () => {
  it.each([
    ['an empty result', 0, 0, 0, false],
    ['a first page with more to come', 5, 0, 2, true],
    ['a middle page', 5, 2, 2, true],
    ['a partial last page', 5, 4, 1, false],
    ['a full last page', 4, 2, 2, false],
    ['an offset past the end', 5, 10, 0, false],
  ])('handles %s', (_case, total, offset, returned, hasMore) => {
    expect(
      PaginationMetaDto.from(total, { limit: 2, offset }, returned),
    ).toEqual({ total, limit: 2, offset, hasMore });
  });
});
