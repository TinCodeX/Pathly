import crypto from 'node:crypto';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ERROR_CODES,
  REQUEST_ID_HEADER,
  createApiErrorResponse,
  type ApiErrorFields,
} from '@pathly/shared';
import type { RequestWithId } from './request-id.middleware';

function statusToErrorCode(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return ERROR_CODES.BAD_REQUEST;
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return ERROR_CODES.VALIDATION_ERROR;
    case HttpStatus.UNAUTHORIZED:
      return ERROR_CODES.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ERROR_CODES.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ERROR_CODES.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ERROR_CODES.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ERROR_CODES.RATE_LIMITED;
    default:
      return status >= 500 ? ERROR_CODES.INTERNAL_ERROR : ERROR_CODES.BAD_REQUEST;
  }
}

function isErrorFields(value: unknown): value is ApiErrorFields {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (entry) => Array.isArray(entry) && entry.every((msg) => typeof msg === 'string'),
  );
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();
    const requestId = request.requestId || crypto.randomUUID();

    response.setHeader(REQUEST_ID_HEADER, requestId);

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();

      let code = statusToErrorCode(status);
      let message = exception.message;
      let fields: ApiErrorFields | undefined;

      if (typeof rawResponse === 'string') {
        message = rawResponse;
      } else if (rawResponse && typeof rawResponse === 'object') {
        const body = rawResponse as Record<string, unknown>;
        if (typeof body.code === 'string' && body.code.length > 0) {
          code = body.code;
        }
        if (typeof body.message === 'string' && body.message.length > 0) {
          message = body.message;
        } else if (Array.isArray(body.message)) {
          message = body.message.filter((m): m is string => typeof m === 'string').join('; ');
        }
        if (isErrorFields(body.fields)) {
          fields = body.fields;
        }
      }

      if (status >= 500) {
        this.logger.error(`[${requestId}] ${status} ${request.method} ${request.url}: ${message}`);
        message = 'An internal server error occurred.';
        code = ERROR_CODES.INTERNAL_ERROR;
        fields = undefined;
      }

      response.status(status).json(createApiErrorResponse({ code, message, fields, requestId }));
      return;
    }

    // Never expose internal error messages or stack traces on unexpected exceptions.
    const errMessage = exception instanceof Error ? exception.message : String(exception);
    const errStack = exception instanceof Error ? exception.stack : undefined;
    this.logger.error(
      `[${requestId}] Unhandled error on ${request.method} ${request.url}: ${errMessage}`,
      errStack,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(
      createApiErrorResponse({
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'An internal server error occurred.',
        requestId,
      }),
    );
  }
}
