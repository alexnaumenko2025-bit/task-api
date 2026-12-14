import { describe, expect, it } from 'vitest';
import { TaskStatus } from '../../src/tasks/enums/task-status.enum.js';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { publicTask, statusError, TASKS } from '../helpers/expectations.js';
import { ALICE, bearer, BOB } from '../helpers/test-token.js';

describe('GET /api/v1/tasks/:id', () => {
  const app = useTestApp();
  const get = (id: string) =>
    app.http.get(`${TASKS}/${id}`).set('Authorization', bearer(ALICE));

  it('returns the task without its owner', async () => {
    const task = await createTask(app.tasks, {
      description: 'Two litres',
      status: TaskStatus.InProgress,
    });

    const response = await get(task.id).expect(200);

    expect(response.body).toEqual(
      publicTask(await app.tasks.findOneByOrFail({ id: task.id })),
    );
  });

  it('answers the same 404 for a missing and a foreign task', async () => {
    const foreign = await createTask(app.tasks, { ownerId: BOB });

    for (const id of [foreign.id, '999999']) {
      const response = await get(id);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(statusError(response, 404, 'Not Found'));
    }
  });

  it.each([
    '0',
    '-1',
    '01',
    '+1',
    '1.5',
    '1e3',
    '0x1',
    '%201',
    'abc',
    '9223372036854775808',
    '99999999999999999999',
  ])('rejects the id %s', async (id) => {
    const response = await get(id);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: 'id must be a positive bigint',
    });
  });

  it('keeps the precision of ids beyond Number.MAX_SAFE_INTEGER', async () => {
    // Identity columns take an explicit value only when told to.
    const ids = ['9007199254740992', '9007199254740993', '9223372036854775807'];
    for (const id of ids) {
      await app.tasks.query(
        'INSERT INTO tasks (id, owner_id, title) OVERRIDING SYSTEM VALUE VALUES ($1, $2, $3)',
        [id, ALICE, `Task ${id}`],
      );
    }

    for (const id of ids) {
      const response = await get(id).expect(200);

      expect(response.body).toMatchObject({ id, title: `Task ${id}` });
    }
  });

  it('accepts the largest bigint as an id that may be missing', async () => {
    await get('9223372036854775807').expect(404);
  });
});
