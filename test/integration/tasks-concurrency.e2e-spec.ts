import { describe, expect, it } from 'vitest';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { TASKS } from '../helpers/expectations.js';
import { lockTask } from '../helpers/lock-task.js';
import { ALICE, bearer } from '../helpers/test-token.js';

describe('concurrent requests for one task', () => {
  const app = useTestApp();

  // Supertest sends a request only once it is awaited or given a then().
  const patch = (id: string, body: object) =>
    app.http
      .patch(`${TASKS}/${id}`)
      .set('Authorization', bearer(ALICE))
      .send(body)
      .then((response) => response);
  const remove = (id: string) =>
    app.http
      .delete(`${TASKS}/${id}`)
      .set('Authorization', bearer(ALICE))
      .then((response) => response);

  /** Queues the second request behind the first one, then lets both run. */
  async function overlap<A, B>(
    id: string,
    first: () => Promise<A>,
    second: () => Promise<B>,
  ): Promise<[A, B]> {
    const lock = await lockTask(app.tasks.manager.dataSource, id);
    try {
      const a = first();
      await lock.waitForBlocked(1);
      const b = second();
      await lock.waitForBlocked(2);
      await lock.release();
      return await Promise.all([a, b]);
    } finally {
      await lock.release();
    }
  }

  it('keeps both changes when updates touch different fields', async () => {
    const { id } = await createTask(app.tasks);

    const responses = await overlap(
      id,
      () => patch(id, { title: 'Renamed' }),
      () => patch(id, { status: 'done' }),
    );

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    await expect(app.tasks.findOneBy({ id })).resolves.toMatchObject({
      title: 'Renamed',
      status: 'done',
    });
  });

  it('lets the later update win on the same field', async () => {
    const { id } = await createTask(app.tasks);

    const responses = await overlap(
      id,
      () => patch(id, { title: 'First' }),
      () => patch(id, { title: 'Second' }),
    );

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    await expect(app.tasks.findOneBy({ id })).resolves.toMatchObject({
      title: 'Second',
    });
  });

  it('deletes once when two deletes collide', async () => {
    const { id } = await createTask(app.tasks);

    const responses = await overlap(
      id,
      () => remove(id),
      () => remove(id),
    );

    expect(responses.map((response) => response.status)).toEqual([204, 404]);
  });

  it('does not bring back a task deleted ahead of an update', async () => {
    const { id } = await createTask(app.tasks);

    const responses = await overlap(
      id,
      () => remove(id),
      () => patch(id, { title: 'Too late' }),
    );

    expect(responses.map((response) => response.status)).toEqual([204, 404]);
    await expect(app.tasks.count()).resolves.toBe(0);
  });

  it('answers both when a delete queues behind an update', async () => {
    const { id } = await createTask(app.tasks);

    const responses = await overlap(
      id,
      () => patch(id, { title: 'Last words' }),
      () => remove(id),
    );

    expect(responses.map((response) => response.status)).toEqual([200, 204]);
    await expect(app.tasks.count()).resolves.toBe(0);
  });

  it(
    'gives up on a blocked statement and recovers',
    { timeout: 15_000 },
    async () => {
      const { id } = await createTask(app.tasks);
      const lock = await lockTask(app.tasks.manager.dataSource, id);

      try {
        const response = await patch(id, { title: 'Blocked' });
        expect(response.status).toBe(500);
      } finally {
        await lock.release();
      }

      expect((await patch(id, { title: 'Free again' })).status).toBe(200);
    },
  );
});
