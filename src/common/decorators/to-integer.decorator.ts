import { Transform } from 'class-transformer';

/**
 * Converts a string of digits and leaves everything else for the validators to
 * reject. Number() alone would accept "", " 1", "1e2" and "0x1".
 */
export const ToInteger = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : value,
  );
