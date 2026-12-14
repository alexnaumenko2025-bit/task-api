import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type Environment, validateEnvironment } from './config/environment.js';
import { createTypeOrmOptions } from './database/typeorm-options.js';
import { HealthModule } from './health/health.module.js';
import { NotFoundFallbackService } from './infrastructure/http/not-found-fallback.service.js';
import { LoggingModule } from './infrastructure/logging/logging.module.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    LoggingModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) =>
        createTypeOrmOptions(config.get('DATABASE_URL', { infer: true })),
    }),
    TasksModule,
    HealthModule,
  ],
  providers: [NotFoundFallbackService],
})
export class AppModule {}
