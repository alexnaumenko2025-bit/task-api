import { beforeEach, describe, expect, it } from 'vitest';
import type { Task } from '../../src/tasks/entities/task.entity.js';
import { TaskStatus } from '../../src/tasks/enums/task-status.enum.js';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import {
  publicTask,
  statusError,
  TASKS,
  validationError,
} from '../helpers/expectations.js';
import { ALICE, bearer, BOB } from '../helpers/test-token.js';

// Far in the past, so that a new updatedAt is later without any waiting.
const PAST = new Date('2020-01-01T00:00:00.000Z');

describe('PATCH /api/v1/tasks/:id', () => {
  const app = useTestApp();
  let task: Task;

  const patch = (id = task.id, user = ALICE) =>
    app.http.patch(`${TASKS}/${id}`).set('Authorization', bearer(user));
  const stored = () => app.tasks.findOneByOrFail({ id: task.id });

  // Runs after the hook that empties the table.
  beforeEach(async () => {
    const { id } = await createTask(app.tasks, {
      title: 'Buy milk',
      description: 'Two litres',
      status: TaskStatus.Done,
      createdAt: PAST,
      updatedAt: PAST,
    });
    task = await app.tasks.findOneByOrFail({ id });
  });

  it.each<[string, object, object]>([
    ['the title, trimmed', { title: '  Buy bread ' }, { title: 'Buy bread' }],
    [
      'the description',
      { description: 'One litre' },
      { description: 'One litre' },
    ],
    ['the description to null', { description: null }, { description: null }],
    [
      'the status, reopening a done task',
      { status: 'todo' },
      { status: 'todo' },
    ],
    [
      'every field',
      { title: 'New', description: 'Text', status: 'in_progress' },
      { title: 'New', description: 'Text', status: 'in_progress' },
    ],
  ])('changes %s and nothing else', async (_case, body, changed) => {
    const response = await patch().send(body).expect(200);

    const after = await stored();
    expect(after).toEqual(
      Object.assign({}, task, changed, { updatedAt: after.updatedAt }),
    );
    expect(after.updatedAt.getTime()).toBeGreaterThan(PAST.getTime());
    expect(response.body).toEqual(publicTask(after));
  });

  it.each<[string, object]>([
    ['an empty object', {}],
    ['a null title', { title: null }],
    ['an empty title', { title: '' }],
    ['a whitespace title', { title: '   ' }],
    ['a title of 256 characters', { title: 'x'.repeat(256) }],
    ['a NUL in the title', { title: 'a\u0000' }],
    ['a numeric description', { description: 5 }],
    ['a description of 2001 characters', { description: 'd'.repeat(2001) }],
    ['a null status', { status: null }],
    ['an unknown status', { status: 'blocked' }],
    ['an unknown property', { title: 'x', priority: 1 }],
    ['ownerId alone', { ownerId: BOB }],
    ['ownerId beside a valid field', { title: 'x', ownerId: BOB }],
    ['id', { id: '999' }],
    ['createdAt', { createdAt: '2020-01-01T00:00:00Z' }],
    ['updatedAt', { updatedAt: '2020-01-01T00:00:00Z' }],
    ['an empty array', []],
    ['an array of changes', [{ title: 'x' }]],
  ])('rejects %s and changes nothing', async (_case, body) => {
    const response = await patch().send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(validationError(response));
    await expect(stored()).resolves.toEqual(task);
  });

  it.each([
    '{"__proto__":1}',
    '{"constructor":1}',
    '{"title":"x","toString":1}',
  ])('rejects the reserved property name in %s', async (body) => {
    await patch().type('json').send(body).expect(400);

    await expect(stored()).resolves.toEqual(task);
  });

  it('rejects a request without a body', async () => {
    await patch().expect(400);

    await expect(stored()).resolves.toEqual(task);
  });

  it("answers 404 for another user's task and leaves it intact", async () => {
    const response = await patch(task.id, BOB).send({ title: 'Mine now' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual(statusError(response, 404, 'Not Found'));
    await expect(stored()).resolves.toEqual(task);
  });

  it('answers 404 for a missing task and creates none', async () => {
    await patch('999999').send({ title: 'x' }).expect(404);

    await expect(app.tasks.find()).resolves.toEqual([task]);
  });

  it('rejects an invalid id', async () => {
    await patch('0').send({ title: 'x' }).expect(400);
  });
});
