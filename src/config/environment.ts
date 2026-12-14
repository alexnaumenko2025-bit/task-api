import { plainToInstance, Type } from 'class-transformer';
import { IsIn, IsInt, IsUrl, Max, Min, validateSync } from 'class-validator';

export class Environment {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL: string = 'info';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsUrl({
    protocols: ['postgres', 'postgresql'],
    require_protocol: true,
    require_tld: false,
  })
  DATABASE_URL!: string;
}

export function validateEnvironment(
  source: Record<string, unknown>,
): Environment {
  const environment = plainToInstance(
    Environment,
    {
      NODE_ENV: source.NODE_ENV,
      PORT: source.PORT,
      LOG_LEVEL: source.LOG_LEVEL,
      DATABASE_URL: source.DATABASE_URL,
    },
    { exposeDefaultValues: true },
  );

  const errors = validateSync(environment);
  if (errors.length > 0) {
    // Constraint messages name the variable but never include its value.
    const details = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(`Invalid environment: ${details.join('; ')}`);
  }

  return environment;
}
