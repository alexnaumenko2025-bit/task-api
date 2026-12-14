import { applyDecorators } from '@nestjs/common';
import { IsString, NotContains } from 'class-validator';
import { MaxCodePoints } from '../../common/validators/max-code-points.validator.js';

export const IsTaskDescription = () =>
  applyDecorators(IsString(), MaxCodePoints(2000), NotContains('\u0000'));
