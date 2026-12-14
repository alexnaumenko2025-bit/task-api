import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * With a global prefix, Nest answers unknown paths only below it, which leaves
 * the rest to Express and its HTML page. This hook runs after every route is
 * registered, so the handler only sees requests nothing else took.
 */
@Injectable()
export class NotFoundFallbackService implements OnApplicationBootstrap {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  onApplicationBootstrap(): void {
    this.adapterHost.httpAdapter.use(
      (request: IncomingMessage, response: ServerResponse) => {
        response.statusCode = 404;
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(
          JSON.stringify({
            statusCode: 404,
            message: 'Not Found',
            requestId: request.id,
          }),
        );
      },
    );
  }
}
