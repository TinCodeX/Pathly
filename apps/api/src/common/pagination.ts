import { BadRequestException } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import {
  ERROR_CODES,
  PAGINATION_DEFAULTS,
  normalizePaginationLimit,
  type PaginatedResponse,
  type PersistedRole,
} from '@pathly/shared';
import type { AuthenticatedUser } from './auth/authenticated-request';

export class PaginationQueryDto {
  @ApiPropertyOptional({
    minimum: PAGINATION_DEFAULTS.MIN_LIMIT,
    maximum: PAGINATION_DEFAULTS.MAX_LIMIT,
    default: PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Transform(({ value }) => (value === undefined || value === '' ? undefined : Number(value)))
  @IsInt()
  @Min(PAGINATION_DEFAULTS.MIN_LIMIT)
  @Max(PAGINATION_DEFAULTS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: 'Opaque cursor (record UUID from previous page)' })
  @IsOptional()
  @IsUUID('4', { message: 'Cursor must be a valid UUID.' })
  cursor?: string;
}

export function resolveLimit(limit?: number): number {
  return normalizePaginationLimit(limit);
}

export function buildPaginatedResponse<T extends { id: string }>(
  rows: readonly T[],
  requestedLimit?: number,
): PaginatedResponse<T> {
  const limit = resolveLimit(requestedLimit);
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : [...rows];
  const lastItem = data[data.length - 1];
  return {
    data,
    pageInfo: {
      nextCursor: hasMore && lastItem ? lastItem.id : null,
      hasMore,
      limit,
    },
  };
}

export function isPrismaError(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}

export function isContentEditor(user?: AuthenticatedUser): boolean {
  if (!user) return false;
  return (
    user.roles.includes('CONTENT_ADMIN' as PersistedRole) ||
    user.roles.includes('SYSTEM_ADMIN' as PersistedRole)
  );
}

export function assertUuid(value: string, label = 'ID'): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException({
      code: ERROR_CODES.BAD_REQUEST,
      message: `${label} must be a valid UUID.`,
    });
  }
}
