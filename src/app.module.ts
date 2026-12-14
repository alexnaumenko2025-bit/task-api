import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { type Environment, validateEnvironment } from './config/environment.js';
import { createTypeOrmOptions } from './database/typeorm-options.js';
import { HealthModule } from './health/health.module.js';
import { NotFoundFallbackService } from './infrastructure/http/not-found-fallback.service.js';
import { LoggingModule } from './infrastructure/logging/logging.module.js';
import { TasksModule } from './tasks/tasks.module.js';

// Ends a slow or blocked statement, so that it cannot hold a pooled connection.
const STATEMENT_TIMEOUT_MS = 5000;

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    LoggingModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        ...createTypeOrmOptions(config.get('DATABASE_URL', { infer: true })),
        // Not among the shared options: a migration may take longer.
        extra: { statement_timeout: STATEMENT_TIMEOUT_MS },
      }),
    }),
    AuthModule,
    TasksModule,
    HealthModule,
  ],
  providers: [NotFoundFallbackService],
})
export class AppModule {}
