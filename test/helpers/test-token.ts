import { JwtService } from '@nestjs/jwt';
import { createHmac } from 'node:crypto';
import { inject } from 'vitest';
import './provided-context.js';
import type { TokenOptions } from './token-options.js';

export const ALICE = 'alice';
export const BOB = 'bob';

/** The claims of a valid token. An override of undefined removes a claim. */
export function tokenClaims(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: ALICE,
    iss: process.env.JWT_ISSUER,
    aud: process.env.JWT_AUDIENCE,
    iat: now,
    exp: now + 300,
    ...overrides,
  };
  // jsonwebtoken rejects a claim that is present but undefined.
  return JSON.parse(JSON.stringify(claims)) as Record<string, unknown>;
}

export function signToken({
  claims,
  algorithm = 'RS256',
  privateKey = inject('testKeys').privateKey,
}: TokenOptions = {}): string {
  return new JwtService().sign(tokenClaims(claims), { algorithm, privateKey });
}

/** Tokens that a signing library will not produce: unsigned, or HMAC. */
export function forgeToken(algorithm: 'none' | 'HS256', secret = ''): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const content = `${encode({ alg: algorithm, typ: 'JWT' })}.${encode(tokenClaims())}`;
  const signature =
    algorithm === 'none'
      ? ''
      : createHmac('sha256', secret).update(content).digest('base64url');
  return `${content}.${signature}`;
}

/** An Authorization header value for the given subject. */
export function bearer(subject: string): string {
  return `Bearer ${signToken({ claims: { sub: subject } })}`;
}
