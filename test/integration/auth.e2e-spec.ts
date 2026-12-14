import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, inject, it } from 'vitest';
import { createTask } from '../factories/task.factory.js';
import { createTestApp, useTestApp } from '../helpers/create-test-app.js';
import { statusError, TASKS } from '../helpers/expectations.js';
import {
  ALICE,
  bearer,
  BOB,
  forgeToken,
  signToken,
} from '../helpers/test-token.js';
import { UnannotatedController } from '../helpers/unannotated.controller.js';

const { privateKey: foreignKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const withClaims = (claims: Record<string, unknown>) => () =>
  `Bearer ${signToken({ claims })}`;

/** A valid signature of alice, moved onto a payload that names bob. */
function tamperedToken(): string {
  const [header, , signature] = signToken().split('.');
  const [, payload] = signToken({ claims: { sub: BOB } }).split('.');
  return `${header}.${payload}.${signature}`;
}

const now = () => Math.floor(Date.now() / 1000);

describe('authentication', () => {
  const app = useTestApp();

  it.each<[string, () => string]>([
    ['another scheme', () => `Basic ${signToken()}`],
    ['no scheme', () => signToken()],
    ['an empty bearer token', () => 'Bearer '],
    ['a value that is not a JWT', () => 'Bearer not-a-token'],
    ['undecodable JWT segments', () => 'Bearer a.b.c'],
    [
      'a signature from another key',
      () => `Bearer ${signToken({ privateKey: foreignKey })}`,
    ],
    ['a tampered payload', () => `Bearer ${tamperedToken()}`],
    ['an expired token', () => withClaims({ exp: now() - 60 })()],
    ['a token without exp', withClaims({ exp: undefined })],
    ['a wrong issuer', withClaims({ iss: 'someone-else' })],
    ['a missing issuer', withClaims({ iss: undefined })],
    ['a wrong audience', withClaims({ aud: 'another-api' })],
    ['a missing audience', withClaims({ aud: undefined })],
    ['RS512', () => `Bearer ${signToken({ algorithm: 'RS512' })}`],
    ['PS256', () => `Bearer ${signToken({ algorithm: 'PS256' })}`],
    [
      'HS256 keyed with the public key',
      () => {
        const publicKey = readFileSync(
          inject('testKeys').publicKeyPath,
          'utf8',
        );
        return `Bearer ${forgeToken('HS256', publicKey)}`;
      },
    ],
    ['an unsigned token', () => `Bearer ${forgeToken('none')}`],
    ['a missing subject', withClaims({ sub: undefined })],
    ['a numeric subject', withClaims({ sub: 42 })],
    ['an array subject', withClaims({ sub: [ALICE] })],
    ['an empty subject', withClaims({ sub: '' })],
    ['a whitespace subject', withClaims({ sub: ' \t\n' })],
    ['a subject with NUL', withClaims({ sub: 'alice\u0000' })],
  ])('rejects %s', async (_case, authorization) => {
    const response = await app.http
      .get(TASKS)
      .set('Authorization', authorization());

    expect(response.status).toBe(401);
    expect(response.body).toEqual(statusError(response, 401, 'Unauthorized'));
  });

  it.each([
    ['post', ''],
    ['get', ''],
    ['get', '/:id'],
    ['patch', '/:id'],
    ['delete', '/:id'],
  ] as const)(
    'requires a token to %s tasks%s and changes nothing',
    async (method, path) => {
      const task = await createTask(app.tasks);

      const response = await app.http[method](
        TASKS + path.replace(':id', task.id),
      ).send({ title: 'Changed' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual(statusError(response, 401, 'Unauthorized'));
      await expect(app.tasks.find()).resolves.toEqual([
        expect.objectContaining({ id: task.id, title: task.title }),
      ]);
    },
  );

  it('accepts a valid token of each user, in any case of the scheme', async () => {
    for (const authorization of [
      bearer(ALICE),
      bearer(BOB),
      `bearer ${signToken()}`,
    ]) {
      await app.http.get(TASKS).set('Authorization', authorization).expect(200);
    }
  });

  it('protects a controller that declares nothing about authentication', async () => {
    const extended = await createTestApp([UnannotatedController]);

    try {
      const http = request(extended.getHttpServer());
      await http.get('/api/v1/unannotated').expect(401);
      await http
        .get('/api/v1/unannotated')
        .set('Authorization', bearer(ALICE))
        .expect(200, { reached: true });
    } finally {
      await extended.close();
    }
  });
});
