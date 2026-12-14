import { Transform } from 'class-transformer';

/** Trims strings and leaves other values for the validators to reject. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
