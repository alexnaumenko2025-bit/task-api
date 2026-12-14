import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { Task } from '../tasks/entities/task.entity.js';

/** Shared by the application and the migration CLI. */
export function createTypeOrmOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [Task],
    migrations: [join(import.meta.dirname, 'migrations', '*.js')],
    // Without a limit, an unreachable server leaves requests waiting.
    connectTimeoutMS: 5000,
    synchronize: false,
    migrationsRun: false,
    // Query and error logs include parameters, which contain task contents.
    logging: false,
    // An undefined ownerId must never silently drop the ownership filter.
    invalidWhereValuesBehavior: { null: 'throw', undefined: 'throw' },
  };
}
