import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { PaginationQueryDto } from './pagination-query.dto.js';

function parse(query: Record<string, unknown>) {
  const dto = plainToInstance(PaginationQueryDto, query);
  return { dto, errors: validateSync(dto) };
}

describe('PaginationQueryDto', () => {
  it('applies defaults', () => {
    const { dto, errors } = parse({});
    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ limit: 20, offset: 0 });
  });

  it('converts digit strings to numbers', () => {
    const { dto, errors } = parse({ limit: '100', offset: '7' });
    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ limit: 100, offset: 7 });
  });

  it.each([
    ['limit', '0'],
    ['limit', '101'],
    ['limit', ''],
    ['limit', ' 1'],
    ['limit', '1.5'],
    ['limit', '1e2'],
    ['limit', '0x1'],
    ['limit', ['1', '2']],
    ['offset', '-1'],
    ['offset', 'abc'],
    ['offset', '9007199254740992'],
  ])('rejects %s=%j', (property, value) => {
    const { errors } = parse({ [property]: value });
    expect(errors.map((error) => error.property)).toEqual([property]);
  });
});
