import { describe, expect, it } from 'vitest';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { statusError, TASKS } from '../helpers/expectations.js';
import { ALICE, bearer, BOB } from '../helpers/test-token.js';

describe('DELETE /api/v1/tasks/:id', () => {
  const app = useTestApp();
  const remove = (id: string, user = ALICE) =>
    app.http.delete(`${TASKS}/${id}`).set('Authorization', bearer(user));

  it('removes only that row and answers 204 without a body', async () => {
    const task = await createTask(app.tasks);
    const kept = await createTask(app.tasks);

    const response = await remove(task.id).expect(204);

    expect(response.text).toBe('');
    await expect(app.tasks.find()).resolves.toEqual([kept]);
  });

  it('answers 404 afterwards', async () => {
    const task = await createTask(app.tasks);
    await remove(task.id).expect(204);

    await remove(task.id).expect(404);
    await app.http
      .get(`${TASKS}/${task.id}`)
      .set('Authorization', bearer(ALICE))
      .expect(404);
  });

  it("answers 404 for another user's task and keeps it", async () => {
    const task = await createTask(app.tasks);

    const response = await remove(task.id, BOB);

    expect(response.status).toBe(404);
    expect(response.body).toEqual(statusError(response, 404, 'Not Found'));
    await expect(app.tasks.existsBy({ id: task.id })).resolves.toBe(true);
  });

  it('answers 404 for a missing task and 400 for an invalid id', async () => {
    await remove('999999').expect(404);
    await remove('0').expect(400);
  });
});
