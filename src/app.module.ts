import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type Environment, validateEnvironment } from './config/environment.js';
import { createTypeOrmOptions } from './database/typeorm-options.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) =>
        createTypeOrmOptions(config.get('DATABASE_URL', { infer: true })),
    }),
  ],
})
export class AppModule {}
