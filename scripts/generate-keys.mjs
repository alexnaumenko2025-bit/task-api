// Creates the development RSA key pair. Existing keys are never overwritten.
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
} from 'node:crypto';
import {
  existsSync,
  linkSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';

const PRIVATE_KEY = '/keys/private/private.pem';
const PUBLIC_KEY = '/keys/public/public.pem';

// A hard link appears atomically and fails if the target already exists.
function createFile(path, content, mode) {
  const temporary = `${path}.${randomUUID()}`;
  writeFileSync(temporary, content, { mode });
  try {
    linkSync(temporary, path);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  } finally {
    unlinkSync(temporary);
  }
}

if (!existsSync(PRIVATE_KEY)) {
  if (existsSync(PUBLIC_KEY)) {
    throw new Error('A public key exists without its private key. See README.');
  }
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  createFile(
    PRIVATE_KEY,
    privateKey.export({ type: 'pkcs8', format: 'pem' }),
    0o600,
  );
  console.log('Created a development key pair');
}

const publicPem = createPublicKey(
  createPrivateKey(readFileSync(PRIVATE_KEY)),
).export({ type: 'spki', format: 'pem' });

if (!existsSync(PUBLIC_KEY)) {
  createFile(PUBLIC_KEY, publicPem, 0o644);
}
if (readFileSync(PUBLIC_KEY, 'utf8') !== publicPem) {
  throw new Error('The public and private keys do not match. See README.');
}
