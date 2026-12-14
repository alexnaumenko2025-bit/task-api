import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../config/environment.js';
import { createHttpLogger } from './create-http-logger.js';
import { HTTP_LOGGER } from './http-logger.token.js';

@Module({
  providers: [
    {
      provide: HTTP_LOGGER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) =>
        createHttpLogger(
          config.get('LOG_LEVEL', { infer: true }),
          config.get('NODE_ENV', { infer: true }) === 'development',
        ),
    },
  ],
  exports: [HTTP_LOGGER],
})
export class HttpLoggerModule {}
