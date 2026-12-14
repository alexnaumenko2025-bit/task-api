/** What the global setup hands to the test suites. */
export interface TestKeys {
  privateKey: string;
  publicKeyPath: string;
}

declare module 'vitest' {
  interface ProvidedContext {
    testKeys: TestKeys;
  }
}
