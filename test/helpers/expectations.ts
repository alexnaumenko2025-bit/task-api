import type { Response } from 'supertest';
import { expect } from 'vitest';
import type { Task } from '../../src/tasks/entities/task.entity.js';

export const TASKS = '/api/v1/tasks';

/** The exact body of an error that carries only its status text. */
export function statusError(
  response: Response,
  statusCode: number,
  message: string,
) {
  return { statusCode, message, requestId: response.headers['x-request-id'] };
}

/** The body of a 400 written by validation. */
export function validationError(response: Response) {
  return {
    statusCode: 400,
    error: 'Bad Request',
    message: expect.anything() as unknown,
    requestId: response.headers['x-request-id'],
  };
}

/** What the API should answer for a stored task: every field but the owner. */
export function publicTask(task: Task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
