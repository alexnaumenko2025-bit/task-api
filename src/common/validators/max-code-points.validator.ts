import { ValidateBy, type ValidationOptions } from 'class-validator';

export function hasMaxCodePoints(value: unknown, max: number): boolean {
  return (
    typeof value === 'string' &&
    // Code points, not graphemes: that is how varchar(n) counts.
    // oxlint-disable-next-line typescript/no-misused-spread
    [...value].length <= max
  );
}

/**
 * Counts characters as PostgreSQL does. MaxLength skips variation selectors,
 * so it would pass values that do not fit the column.
 */
export function MaxCodePoints(
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    {
      name: 'maxCodePoints',
      constraints: [max],
      validator: {
        validate: (value: unknown) => hasMaxCodePoints(value, max),
        defaultMessage: () =>
          '$property must be at most $constraint1 characters',
      },
    },
    options,
  );
}
