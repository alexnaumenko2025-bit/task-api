import { registerAs } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { JwtConfiguration } from '../interfaces/jwt-configuration.interface.js';
import { JwtEnvironment } from './jwt-environment.js';

// Separate from the database environment, so migrations run without keys.
export const jwtConfig = registerAs('jwt', (): JwtConfiguration => {
  const environment = plainToInstance(JwtEnvironment, {
    JWT_ISSUER: process.env.JWT_ISSUER,
    JWT_AUDIENCE: process.env.JWT_AUDIENCE,
    JWT_PUBLIC_KEY_PATH: process.env.JWT_PUBLIC_KEY_PATH,
  });

  const errors = validateSync(environment);
  if (errors.length > 0) {
    const details = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(`Invalid JWT configuration: ${details.join('; ')}`);
  }

  return {
    publicKey: readPublicKey(environment.JWT_PUBLIC_KEY_PATH),
    issuer: environment.JWT_ISSUER,
    audience: environment.JWT_AUDIENCE,
  };
});

function readPublicKey(path: string): string {
  const pem = readFileSync(path, 'utf8');

  // createPublicKey would also accept a private key, which the API must not get.
  if (
    pem.includes('PRIVATE KEY') ||
    createPublicKey(pem).asymmetricKeyType !== 'rsa'
  ) {
    throw new Error(
      'Invalid JWT configuration: JWT_PUBLIC_KEY_PATH must hold an RSA public key',
    );
  }

  return pem;
}
