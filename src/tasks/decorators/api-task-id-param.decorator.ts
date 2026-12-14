import { ApiParam } from '@nestjs/swagger';

export const ApiTaskIdParam = () =>
  ApiParam({
    name: 'id',
    description: 'Positive bigint as a decimal string',
    schema: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' },
    example: '1',
  });
