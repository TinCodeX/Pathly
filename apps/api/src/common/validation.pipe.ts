import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { ERROR_CODES, type ApiErrorFields } from '@pathly/shared';

function collectFieldErrors(
  errors: readonly ValidationError[],
  prefix = '',
  fields: ApiErrorFields = {},
): ApiErrorFields {
  for (const error of errors) {
    const fieldName = prefix ? `${prefix}.${error.property}` : error.property;
    if (error.constraints) {
      const messages = Object.values(error.constraints);
      if (messages.length > 0) {
        fields[fieldName] = [...(fields[fieldName] ?? []), ...messages];
      }
    }
    if (error.children && error.children.length > 0) {
      collectFieldErrors(error.children, fieldName, fields);
    }
  }
  return fields;
}

export function createGlobalValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => {
      const fields = collectFieldErrors(errors);
      return new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed.',
        fields,
      });
    },
  });
}
