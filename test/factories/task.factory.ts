import type { Repository } from 'typeorm';
import type { Task } from '../../src/tasks/entities/task.entity.js';
import { ALICE } from '../helpers/test-token.js';

/** Inserts a task directly, so that a test does not depend on POST. */
export async function createTask(
  tasks: Repository<Task>,
  attributes: Partial<Task> = {},
): Promise<Task> {
  const task = tasks.create({
    ownerId: ALICE,
    title: 'Fixture task',
    description: null,
    ...attributes,
  });
  await tasks.insert(task);
  return task;
}
