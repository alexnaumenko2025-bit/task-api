import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto.js';
import { TaskResponseDto } from './task-response.dto.js';

export class TaskListResponseDto {
  @ApiProperty({ type: () => [TaskResponseDto] })
  data!: TaskResponseDto[];

  @ApiProperty({ type: () => PaginationMetaDto })
  meta!: PaginationMetaDto;
}
