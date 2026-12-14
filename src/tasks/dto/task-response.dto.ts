import type { TaskStatus } from '../enums/task-status.enum.js';
import type { Task } from '../entities/task.entity.js';

/** The public shape of a task. Fields are listed so none is exposed by accident. */
export class TaskResponseDto {
  id!: string;
  title!: string;
  description!: string | null;
  status!: TaskStatus;
  createdAt!: string;
  updatedAt!: string;

  static from(task: Task): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }
}
