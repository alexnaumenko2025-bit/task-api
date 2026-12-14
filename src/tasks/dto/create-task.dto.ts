import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { IsOmittable } from '../../common/decorators/is-omittable.decorator.js';
import { IsTaskDescription } from '../decorators/is-task-description.decorator.js';
import { IsTaskTitle } from '../decorators/is-task-title.decorator.js';
import { TaskStatus } from '../enums/task-status.enum.js';

// Documents what forbidNonWhitelisted enforces.
@ApiSchema({ additionalProperties: false })
export class CreateTaskDto {
  @ApiProperty({ minLength: 1, maxLength: 255, example: 'Buy milk' })
  @IsTaskTitle()
  title!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 2000,
    example: 'Two litres',
  })
  @IsOptional()
  @IsTaskDescription()
  description?: string | null;

  @ApiPropertyOptional({
    enum: TaskStatus,
    enumName: 'TaskStatus',
    default: TaskStatus.Todo,
  })
  @IsOmittable()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
