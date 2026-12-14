import { ValidateIf } from 'class-validator';

/** Skips validation for an omitted value only. IsOptional would also let null through. */
export const IsOmittable = () =>
  ValidateIf((_object, value) => value !== undefined);
