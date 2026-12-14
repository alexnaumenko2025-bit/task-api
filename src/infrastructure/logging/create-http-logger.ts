import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { type HttpLogger, pinoHttp } from 'pino-http';
import { routeTemplate } from './route-template.js';
import { serializeError } from './serialize-error.js';

const SERVICE_NAME = 'task-api';

function accessRecord(
  request: IncomingMessage,
  response: ServerResponse,
  { durationMs }: { durationMs?: number },
) {
  return {
    method: request.method,
    route: routeTemplate(request),
    statusCode: response.statusCode,
    durationMs,
  };
}

/** The one pino logger of the application, with its HTTP access log. */
export function createHttpLogger(level: string, pretty: boolean): HttpLogger {
  return pinoHttp<IncomingMessage, ServerResponse, never>({
    level,
    base: { service: SERVICE_NAME },
    transport: pretty
      ? { target: 'pino-pretty', options: { singleLine: true } }
      : undefined,
    // Requests and responses are reduced to these fields wherever logged.
    serializers: {
      req: ({ method }: { method?: string }) => ({ method }),
      res: ({ statusCode }: { statusCode?: number }) => ({ statusCode }),
      err: serializeError,
    },
    // A safety net for objects that code might log by mistake.
    redact: [
      'authorization',
      'cookie',
      'token',
      'password',
      'DATABASE_URL',
      '*.authorization',
      '*.cookie',
      '*.token',
      '*.password',
      '*.DATABASE_URL',
      '*.headers.authorization',
      '*.headers.cookie',
    ],
    // Always generated here: a client-sent ID is not trusted.
    genReqId: (_request, response) => {
      const id = randomUUID();
      response.setHeader('X-Request-ID', id);
      return id;
    },
    customAttributeKeys: { reqId: 'requestId', responseTime: 'durationMs' },
    // Binds only requestId to the logs made while handling a request.
    quietReqLogger: true,
    quietResLogger: true,
    customLogLevel: (request, response) => {
      if (response.statusCode >= 500) return 'error';
      // The container healthcheck would otherwise log every few seconds.
      return routeTemplate(request) === '/health' ? 'silent' : 'info';
    },
    customSuccessObject: accessRecord,
    customErrorObject: (request, response, _error, value) =>
      accessRecord(request, response, value as { durationMs?: number }),
  });
}
