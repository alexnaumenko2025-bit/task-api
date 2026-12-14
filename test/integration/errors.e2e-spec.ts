import { describe, expect, it, vi } from 'vitest';
import { TasksService } from '../../src/tasks/tasks.service.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { statusError, TASKS } from '../helpers/expectations.js';
import { ALICE, bearer } from '../helpers/test-token.js';

const SECRET = 'do-not-echo-this';
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('errors and request IDs', () => {
  const app = useTestApp();
  const authorized = (method: 'get' | 'post' | 'patch', path: string) =>
    app.http[method](path).set('Authorization', bearer(ALICE));

  it.each([
    ['post', TASKS],
    ['patch', `${TASKS}/1`],
  ] as const)(
    'answers malformed JSON to %s with a bare 400',
    async (method, path) => {
      const response = await authorized(method, path)
        .type('json')
        .send(`{"title":"${SECRET}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual(statusError(response, 400, 'Bad Request'));
    },
  );

  it('answers an oversized body with 413', async () => {
    const response = await authorized('post', TASKS).send({
      title: SECRET.repeat(10_000),
    });

    expect(response.status).toBe(413);
    expect(response.body).toEqual(
      statusError(response, 413, 'Payload Too Large'),
    );
  });

  it.each([
    ['get', '/'],
    ['get', `/nope?token=${SECRET}`],
    ['get', `/api/${SECRET}`],
    ['get', '/api'],
    ['get', '/tasks'],
    ['get', '/api/v2/tasks'],
    ['get', '/api/health'],
    ['get', '/api/v1/health'],
    ['post', '/health'],
  ] as const)('answers %s %s with a JSON 404', async (method, path) => {
    const response = await authorized(method, path);

    expect(response.status).toBe(404);
    expect(response.body).toEqual(statusError(response, 404, 'Not Found'));
  });

  it.each([
    `${TASKS}?status=${SECRET}`,
    `${TASKS}?sortBy=${SECRET}`,
    `${TASKS}/${SECRET}`,
  ])('does not echo the rejected value in GET %s', async (path) => {
    const response = await authorized('get', path).expect(400);

    expect(response.text).not.toContain(SECRET);
  });

  it('answers an unexpected exception with a bare 500', async () => {
    const failure = new Error(
      `${SECRET}: SELECT * FROM tasks failed at db.internal:5432`,
    );
    const findOne = vi
      .spyOn(TasksService.prototype, 'findOne')
      .mockRejectedValue(failure);

    try {
      const response = await authorized('get', `${TASKS}/1`);

      expect(findOne).toHaveBeenCalledOnce();
      expect(response.status).toBe(500);
      expect(response.headers['x-request-id']).toMatch(UUID);
      // The exact body, so no message, stack trace or SQL can come with it.
      expect(response.body).toEqual(
        statusError(response, 500, 'Internal Server Error'),
      );
      expect(response.text).not.toContain(SECRET);
    } finally {
      findOne.mockRestore();
    }
  });

  it('generates a new request ID for every request', async () => {
    const ids: unknown[] = [];
    for (const path of ['/health', '/health', TASKS, '/nope']) {
      const response = await app.http
        .get(path)
        .set('X-Request-ID', 'chosen-by-client');
      ids.push(response.headers['x-request-id']);
    }

    for (const id of ids) {
      expect(id).toMatch(UUID);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });
});
