import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import type { HttpLogger } from 'pino-http';
import { HttpLoggerModule } from './http-logger.module.js';
import { HTTP_LOGGER } from './http-logger.token.js';

/**
 * configureApp mounts the HTTP logger ahead of the body parser, so that requests
 * rejected there are logged too. useExisting makes nestjs-pino only carry that
 * request logger to injected loggers instead of adding a second one.
 */
@Module({
  imports: [
    HttpLoggerModule,
    LoggerModule.forRootAsync({
      imports: [HttpLoggerModule],
      inject: [HTTP_LOGGER],
      useFactory: (httpLogger: HttpLogger) => ({
        // Keeps the serializers of the logger it derives from.
        pinoHttp: { logger: httpLogger.logger, wrapSerializers: false },
        useExisting: true,
      }),
    }),
  ],
  exports: [HttpLoggerModule],
})
export class LoggingModule {}
