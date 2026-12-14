import { ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { IsOmittable } from '../../common/decorators/is-omittable.decorator.js';
import { IsTaskDescription } from '../decorators/is-task-description.decorator.js';
import { IsTaskTitle } from '../decorators/is-task-title.decorator.js';
import { TaskStatus } from '../enums/task-status.enum.js';

// Not a PartialType of CreateTaskDto: that would also accept a null title.
// The schema options document forbidNonWhitelisted and the service's refusal
// of an empty change.
@ApiSchema({ additionalProperties: false, minProperties: 1 })
export class UpdateTaskDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 255, example: 'Buy bread' })
  @IsOmittable()
  @IsTaskTitle()
  title?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 2000,
    example: null,
    description: 'null clears the description',
  })
  @IsOptional()
  @IsTaskDescription()
  description?: string | null;

  @ApiPropertyOptional({
    enum: TaskStatus,
    enumName: 'TaskStatus',
    example: TaskStatus.Done,
  })
  @IsOmittable()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
