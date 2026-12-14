import type { DataSourceOptions } from 'typeorm';
import { Task } from '../tasks/task.entity.js';
import { CreateTasks1797260854914 } from './migrations/1797260854914-CreateTasks.js';

/** Shared by the application and the migration CLI. */
export function createTypeOrmOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [Task],
    migrations: [CreateTasks1797260854914],
    synchronize: false,
    migrationsRun: false,
    // Query and error logs include parameters, which contain task contents.
    logging: false,
    // An undefined ownerId must never silently drop the ownership filter.
    invalidWhereValuesBehavior: { null: 'throw', undefined: 'throw' },
  };
}
