// Stands in for Laravel: prints a short-lived access token for one subject.
import { JwtService } from '@nestjs/jwt';
import { readFileSync } from 'node:fs';

const [subject, ...rest] = process.argv.slice(2);
if (!subject?.trim() || rest.length > 0) {
  console.error('Usage: docker compose run --rm token <subject>');
  process.exit(1);
}

const token = new JwtService().sign(
  {},
  {
    algorithm: 'RS256',
    privateKey: readFileSync('/keys/private/private.pem', 'utf8'),
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    subject,
    expiresIn: '1h',
  },
);
process.stdout.write(`${token}\n`);
