const MAX_BIGINT = 9223372036854775807n;

/** A canonical positive decimal string within the PostgreSQL bigint range. */
export function isTaskId(value: string): boolean {
  return /^[1-9][0-9]{0,18}$/.test(value) && BigInt(value) <= MAX_BIGINT;
}
