import type { IncomingMessage } from 'node:http';

/** What Express adds to a request once a route has matched. */
export interface RoutedRequest extends IncomingMessage {
  baseUrl?: string;
  route?: { path?: unknown };
}
