import type { Task } from '../entities/task.entity.js';

export type PublicTask = Pick<
  Task,
  'id' | 'title' | 'description' | 'status' | 'createdAt' | 'updatedAt'
>;
