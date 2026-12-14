/** Makes input literal in a PostgreSQL LIKE pattern, where backslash escapes. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
