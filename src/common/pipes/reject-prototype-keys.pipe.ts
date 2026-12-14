import {
  type ArgumentMetadata,
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';

const RESERVED_KEYS = new Set(Object.getOwnPropertyNames(Object.prototype));

/**
 * class-validator looks allowed properties up in a plain object, so its
 * whitelist lets unknown keys such as "constructor" or "__proto__" through.
 * Runs before ValidationPipe on bodies and query strings.
 */
@Injectable()
export class RejectPrototypeKeysPipe implements PipeTransform {
  transform(value: unknown, { type }: ArgumentMetadata): unknown {
    if (
      (type === 'body' || type === 'query') &&
      typeof value === 'object' &&
      value !== null
    ) {
      const errors = Object.keys(value)
        .filter((key) => RESERVED_KEYS.has(key))
        .map((key) => `property ${key} should not exist`);
      if (errors.length > 0) {
        throw new BadRequestException(errors);
      }
    }
    return value;
  }
}
