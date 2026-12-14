import {
  type ArgumentsHost,
  Catch,
  HttpException,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { STATUS_CODES } from 'node:http';
import { serializeError } from '../logging/serialize-error.js';

/**
 * Passes on the 4xx answers the application writes itself. Every other error is
 * answered with its status text only: a parser message can echo the request
 * body, and a server error can carry internal details. Nest's default handler
 * also logs unknown errors whole, including the parameters of a failed query,
 * so only the status, error type, code and stack frames are logged here.
 * A 404 gets the status text too: Nest's own for an unknown route echoes the URL.
 * Every answer carries the request ID.
 */
@Catch()
export class SafeExceptionsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(SafeExceptionsFilter.name);

  override catch(exception: unknown, host: ArgumentsHost): void {
    const status = this.statusOf(exception);
    if (status >= 500) {
      this.logError(status, exception);
    }

    const { id } = host.switchToHttp().getRequest<{ id?: unknown }>();
    super.catch(
      new HttpException(
        { ...this.bodyOf(status, exception), requestId: id },
        status,
      ),
      host,
    );
  }

  private bodyOf(status: number, exception: unknown): object {
    // A cause marks an error that the HTTP adapter wrapped, such as bad JSON.
    if (
      status < 500 &&
      status !== 404 &&
      exception instanceof HttpException &&
      exception.cause === undefined
    ) {
      const response = exception.getResponse();
      return typeof response === 'string'
        ? { statusCode: status, message: response }
        : response;
    }

    return {
      statusCode: status,
      message: STATUS_CODES[status] ?? 'Internal Server Error',
    };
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

    this.logger.error({ status, err: serializeError(origin) });
  }
}
