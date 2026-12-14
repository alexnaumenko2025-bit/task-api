import { ApiProperty } from '@nestjs/swagger';
import type { PaginationQueryDto } from './pagination-query.dto.js';

export class PaginationMetaDto {
  @ApiProperty({
    type: 'integer',
    example: 42,
    description: 'All matching items, ignoring limit and offset',
  })
  total!: number;

  @ApiProperty({ type: 'integer', example: 20 })
  limit!: number;

  @ApiProperty({ type: 'integer', example: 0 })
  offset!: number;

  @ApiProperty({ example: true })
  hasMore!: boolean;

  static from(
    total: number,
    { limit, offset }: PaginationQueryDto,
    returned: number,
  ): PaginationMetaDto {
    return { total, limit, offset, hasMore: offset + returned < total };
  }
}
