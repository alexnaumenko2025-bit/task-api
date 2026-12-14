import {
  type INestApplication,
  RequestMethod,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import type { HttpLogger } from 'pino-http';
import { RejectPrototypeKeysPipe } from './common/pipes/reject-prototype-keys.pipe.js';
import { SafeExceptionsFilter } from './infrastructure/filters/safe-exceptions.filter.js';
import { HTTP_LOGGER } from './infrastructure/logging/http-logger.token.js';
import { setupSwagger } from './infrastructure/swagger/setup-swagger.js';

/** Shared by the running application and the HTTP tests. */
export function configureApp(app: INestApplication): void {
  // First, so that every request gets an ID and an access log.
  app.use(app.get<HttpLogger>(HTTP_LOGGER));
  app.useLogger(app.get(Logger));

  app.setGlobalPrefix('api', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new SafeExceptionsFilter(httpAdapter));
  app.useGlobalPipes(
    new RejectPrototypeKeysPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  setupSwagger(app);
}
