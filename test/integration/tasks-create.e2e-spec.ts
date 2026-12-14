import { describe, expect, it } from 'vitest';
import { TaskStatus } from '../../src/tasks/enums/task-status.enum.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { publicTask, TASKS, validationError } from '../helpers/expectations.js';
import { ALICE, bearer, BOB } from '../helpers/test-token.js';

describe('POST /api/v1/tasks', () => {
  const app = useTestApp();
  const post = () => app.http.post(TASKS).set('Authorization', bearer(ALICE));

  it('creates and persists a task with defaults', async () => {
    const response = await post().send({ title: 'Buy milk' }).expect(201);

    expect(response.body).toEqual({
      id: expect.stringMatching(/^[1-9][0-9]*$/),
      title: 'Buy milk',
      description: null,
      status: 'todo',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    const stored = await app.tasks.findOneByOrFail({ id: response.body.id });
    expect(stored.ownerId).toBe(ALICE);
    expect(response.body).toEqual(publicTask(stored));
  });

  it.each(Object.values(TaskStatus))(
    'accepts status %s with a description',
    async (status) => {
      const response = await post()
        .send({ title: 'Task', description: ' Two litres ', status })
        .expect(201);

      expect(response.body).toMatchObject({
        status,
        description: ' Two litres ',
      });
    },
  );

  it('trims the title, before measuring it', async () => {
    const title = 'x'.repeat(255);

    const response = await post()
      .send({ title: `  ${title}\n` })
      .expect(201);

    expect(response.body.title).toBe(title);
  });

  // Limits count code points, as PostgreSQL does: an emoji is one, and a heart
  // with its variation selector is two.
  it.each([
    ['a one-character title', { title: 'x' }],
    ['a title of 255 emoji', { title: '🙂'.repeat(255) }],
    ['a title of 255 code points', { title: `${'❤️'.repeat(127)}x` }],
    ['an empty description', { title: 'x', description: '' }],
    ['a null description', { title: 'x', description: null }],
    [
      'a description of 2000 characters',
      { title: 'x', description: 'd'.repeat(2000) },
    ],
    [
      'a description of 2000 emoji',
      { title: 'x', description: '🙂'.repeat(2000) },
    ],
  ])('stores %s unchanged', async (_case, body) => {
    const response = await post().send(body).expect(201);

    await expect(
      app.tasks.findOneByOrFail({ id: response.body.id }),
    ).resolves.toMatchObject(body);
  });

  it.each<[string, object]>([
    ['no title', {}],
    ['an empty title', { title: '' }],
    ['a whitespace title', { title: ' \t ' }],
    ['a null title', { title: null }],
    ['a numeric title', { title: 5 }],
    ['an array title', { title: ['x'] }],
    ['an object title', { title: {} }],
    ['a title of 256 characters', { title: 'x'.repeat(256) }],
    ['a title of 256 emoji', { title: '🙂'.repeat(256) }],
    ['a title of 256 code points', { title: '❤️'.repeat(128) }],
    ['a NUL in the title', { title: 'a\u0000b' }],
    ['a numeric description', { title: 'x', description: 5 }],
    [
      'a description of 2001 characters',
      { title: 'x', description: 'd'.repeat(2001) },
    ],
    ['a NUL in the description', { title: 'x', description: '\u0000' }],
    ['a null status', { title: 'x', status: null }],
    ['an unknown status', { title: 'x', status: 'blocked' }],
    ['a status in another case', { title: 'x', status: 'DONE' }],
    ['a numeric status', { title: 'x', status: 1 }],
    ['an unknown property', { title: 'x', priority: 1 }],
    ['ownerId', { title: 'x', ownerId: BOB }],
    ['owner_id', { title: 'x', owner_id: BOB }],
    ['id', { title: 'x', id: '999' }],
    ['createdAt', { title: 'x', createdAt: '2020-01-01T00:00:00Z' }],
    ['an empty array', []],
    ['an array of tasks', [{ title: 'x' }]],
  ])('rejects %s', async (_case, body) => {
    const response = await post().send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(validationError(response));
    await expect(app.tasks.count()).resolves.toBe(0);
  });

  it.each([
    '__proto__',
    'constructor',
    'toString',
    'valueOf',
    'hasOwnProperty',
  ])('rejects the reserved property name %s', async (name) => {
    // Raw JSON: an object literal would not keep __proto__ as a key.
    const response = await post()
      .type('json')
      .send(`{"title":"x","${name}":1}`)
      .expect(400);

    expect(response.body.message).toEqual([
      `property ${name} should not exist`,
    ]);
    await expect(app.tasks.count()).resolves.toBe(0);
  });

  it('rejects a request without a body', async () => {
    await post().expect(400);
    await expect(app.tasks.count()).resolves.toBe(0);
  });
});
