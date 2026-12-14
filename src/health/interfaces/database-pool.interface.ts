/** The part of the pg pool that the readiness check uses. */
export interface DatabasePool {
  query(config: { text: string; query_timeout: number }): Promise<unknown>;
}
