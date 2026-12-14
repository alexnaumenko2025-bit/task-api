import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, NotContains } from 'class-validator';
import { IsOmittable } from '../../common/decorators/is-omittable.decorator.js';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { SortOrder } from '../../common/enums/sort-order.enum.js';
import { MaxCodePoints } from '../../common/validators/max-code-points.validator.js';
import { TaskSortField } from '../enums/task-sort-field.enum.js';
import { TaskStatus } from '../enums/task-status.enum.js';

export class ListTasksQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 255,
    description: 'Case-insensitive part of the title, matched literally',
  })
  @IsOmittable()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxCodePoints(255)
  @NotContains('\u0000')
  search?: string;

  @ApiPropertyOptional({ enum: TaskStatus, enumName: 'TaskStatus' })
  @IsOmittable()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({
    enum: TaskSortField,
    enumName: 'TaskSortField',
    default: TaskSortField.CreatedAt,
  })
  @IsOmittable()
  @IsEnum(TaskSortField)
  sortBy: TaskSortField = TaskSortField.CreatedAt;

  @ApiPropertyOptional({
    enum: SortOrder,
    enumName: 'SortOrder',
    default: SortOrder.Desc,
    description: 'Also applies to the id tie-breaker',
  })
  @IsOmittable()
  @IsEnum(SortOrder)
  sortOrder: SortOrder = SortOrder.Desc;
}
