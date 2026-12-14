import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  NotContains,
  ValidateIf,
} from 'class-validator';
import { TaskStatus } from '../enums/task-status.enum.js';
import { MaxCodePoints } from '../../common/validators/max-code-points.validator.js';
import { Trim } from '../../common/decorators/trim.decorator.js';

export class CreateTaskDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxCodePoints(255)
  @NotContains('\u0000')
  title!: string;

  @IsOptional()
  @IsString()
  @MaxCodePoints(2000)
  @NotContains('\u0000')
  description?: string | null;

  // IsOptional would also let null through.
  @ValidateIf((_dto, value) => value !== undefined)
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
