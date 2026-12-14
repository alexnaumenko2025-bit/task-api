import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateEnvironment } from '../config/environment.js';
import { createTypeOrmOptions } from './typeorm-options.js';

// Entry point for the TypeORM CLI. Existing variables take precedence over .env.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const { DATABASE_URL } = validateEnvironment(process.env);

export default new DataSource(createTypeOrmOptions(DATABASE_URL));
