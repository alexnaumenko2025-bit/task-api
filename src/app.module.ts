import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type Environment, validateEnvironment } from './config/environment.js';
import { createTypeOrmOptions } from './database/typeorm-options.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) =>
        createTypeOrmOptions(config.get('DATABASE_URL', { infer: true })),
    }),
    TasksModule,
  ],
})
export class AppModule {}
