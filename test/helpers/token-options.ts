export interface TokenOptions {
  claims?: Record<string, unknown>;
  algorithm?: 'RS256' | 'RS384' | 'RS512' | 'PS256';
  privateKey?: string;
}
