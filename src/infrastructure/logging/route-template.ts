import type { RoutedRequest } from './routed-request.interface.js';

/** The matched pattern, such as /api/v1/tasks/:id. Never the raw URL. */
export function routeTemplate(request: RoutedRequest): string | undefined {
  const path = request.route?.path;
  // Wildcards belong to the not-found handlers, not to a real route.
  return typeof path === 'string' && !path.includes('*')
    ? `${request.baseUrl ?? ''}${path}`
    : undefined;
}
