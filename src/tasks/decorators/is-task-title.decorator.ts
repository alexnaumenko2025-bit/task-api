import { applyDecorators } from '@nestjs/common';
import { IsNotEmpty, IsString, NotContains } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { MaxCodePoints } from '../../common/validators/max-code-points.validator.js';

export const IsTaskTitle = () =>
  applyDecorators(
    Trim(),
    IsString(),
    IsNotEmpty(),
    MaxCodePoints(255),
    NotContains('\u0000'),
  );
