import type { TaskStatus } from '../enums/task-status.enum.js';

/** A row of UPDATE ... RETURNING, keyed by database column names. */
export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  created_at: Date;
  updated_at: Date;
}
