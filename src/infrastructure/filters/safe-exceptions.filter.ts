import {
  type ArgumentsHost,
  Catch,
  HttpException,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { STATUS_CODES } from 'node:http';

/**
 * Passes on the 4xx answers the application writes itself. Every other error is
 * answered with its status text only: a parser message can echo the request
 * body, and a server error can carry internal details. Nest's default handler
 * also logs unknown errors whole, including the parameters of a failed query,
 * so only the status, error type, code and stack frames are logged here.
 */
@Catch()
export class SafeExceptionsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(SafeExceptionsFilter.name);

  override catch(exception: unknown, host: ArgumentsHost): void {
    const status = this.statusOf(exception);

    // A cause marks an error that the HTTP adapter wrapped, such as bad JSON.
    if (
      status < 500 &&
      exception instanceof HttpException &&
      exception.cause === undefined
    ) {
      super.catch(exception, host);
      return;
    }

    if (status >= 500) {
      this.logError(status, exception);
    }
    const message = STATUS_CODES[status] ?? 'Internal Server Error';
    super.catch(
      new HttpException({ statusCode: status, message }, status),
      host,
    );
  }

  private statusOf(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    return this.isHttpError(exception) && exception.statusCode >= 400
      ? exception.statusCode
      : 500;
  }

  private logError(status: number, exception: unknown): void {
    const origin =
      exception instanceof Error && exception.cause instanceof Error
        ? exception.cause
        : exception;
    const error = origin instanceof Error ? origin : undefined;
    const code = (origin as { code?: unknown } | null)?.code;

    this.logger.error(
      `status=${status} ${error?.name ?? 'Unknown error'} code=${typeof code === 'string' ? code : 'none'}`,
      error && this.stackFrames(error),
    );
  }

  // Skips the message first: it can hold data, and even lines that look alike.
  private stackFrames({ stack = '', message }: Error): string {
    return stack
      .slice(stack.indexOf(message) + message.length)
      .split('\n')
      .filter((line) => line.startsWith('    at '))
      .join('\n');
  }
}
