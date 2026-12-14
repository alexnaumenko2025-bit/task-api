import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, useTestApp } from '../helpers/create-test-app.js';
import { TASKS } from '../helpers/expectations.js';
import { ALICE, bearer } from '../helpers/test-token.js';

describe('task lifecycle', () => {
  const app = useTestApp();

  it('creates, reads, updates, finds and deletes a task over HTTP', async () => {
    const authorization = bearer(ALICE);

    const created = await app.http
      .post(TASKS)
      .set('Authorization', authorization)
      .send({ title: 'Buy milk' })
      .expect(201);
    const url = `${TASKS}/${created.body.id}`;

    const read = await app.http
      .get(url)
      .set('Authorization', authorization)
      .expect(200);
    expect(read.body).toEqual(created.body);

    const updated = await app.http
      .patch(url)
      .set('Authorization', authorization)
      .send({ status: 'done' })
      .expect(200);

    const found = await app.http
      .get(`${TASKS}?status=done&search=milk`)
      .set('Authorization', authorization)
      .expect(200);
    expect(found.body.data).toEqual([updated.body]);

    await app.http.delete(url).set('Authorization', authorization).expect(204);
    await app.http.get(url).set('Authorization', authorization).expect(404);
  });

  it('keeps a task across an application restart', async () => {
    const authorization = bearer(ALICE);
    let created;

    const first = await createTestApp();
    try {
      created = await request(first.getHttpServer())
        .post(TASKS)
        .set('Authorization', authorization)
        .send({ title: 'Survive' })
        .expect(201);
    } finally {
      await first.close();
    }

    const second = await createTestApp();
    try {
      const read = await request(second.getHttpServer())
        .get(`${TASKS}/${created.body.id}`)
        .set('Authorization', authorization)
        .expect(200);

      expect(read.body).toEqual(created.body);
    } finally {
      await second.close();
    }
  });
});
