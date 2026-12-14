import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto.js';

const descriptions = {
  400: 'Invalid input',
  401: 'Missing, invalid or expired access token',
  404: 'No such task, or it belongs to another user',
  503: 'The database is unavailable',
};

export const ApiErrorResponses = (...statuses: (keyof typeof descriptions)[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: descriptions[status],
        type: ErrorResponseDto,
      }),
    ),
  );
