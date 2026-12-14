import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jwtConfig } from './jwt.config.js';

const publicKeyEncoding = { type: 'spki', format: 'pem' } as const;
const privateKeyEncoding = { type: 'pkcs8', format: 'pem' } as const;
const rsa = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding,
  privateKeyEncoding,
});
const ec = generateKeyPairSync('ec', {
  namedCurve: 'P-256',
  publicKeyEncoding,
  privateKeyEncoding,
});

describe('jwtConfig', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'jwt-config-'));
    vi.stubEnv('JWT_ISSUER', 'issuer');
    vi.stubEnv('JWT_AUDIENCE', 'audience');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });

  function load(key: string) {
    const path = join(directory, 'key.pem');
    writeFileSync(path, key);
    vi.stubEnv('JWT_PUBLIC_KEY_PATH', path);
    return jwtConfig();
  }

  it('accepts an RSA public key', () => {
    expect(load(rsa.publicKey)).toEqual({
      publicKey: rsa.publicKey,
      issuer: 'issuer',
      audience: 'audience',
    });
  });

  it.each([
    ['a private key', rsa.privateKey],
    ['an EC public key', ec.publicKey],
  ])('refuses %s', (_case, key) => {
    expect(() => load(key)).toThrow('must hold an RSA public key');
  });
});
