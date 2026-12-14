export interface RowLock {
  /** Resolves once this many statements wait for a lock. */
  waitForBlocked(count: number): Promise<void>;
  release(): Promise<void>;
}
