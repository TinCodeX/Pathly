// Shared API constants, error response envelope, and cursor pagination contracts.

export const API_PREFIX = '/api/v1' as const;
export const REQUEST_ID_HEADER = 'x-request-id' as const;
export const SESSION_COOKIE_DEFAULT_NAME = 'pathly_session' as const;

export const ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  CSRF_INVALID: 'CSRF_INVALID',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export type ApiErrorFields = Record<string, string[]>;

export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: ApiErrorFields;
  requestId: string;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export function createApiErrorResponse(params: ApiErrorBody): ApiErrorResponse {
  const { code, message, fields, requestId } = params;
  return {
    error: fields ? { code, message, fields, requestId } : { code, message, requestId },
  };
}

export const PAGINATION_DEFAULTS = {
  MIN_LIMIT: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export interface CursorPaginationQuery {
  limit?: number;
  cursor?: string;
}

export interface PageInfo {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pageInfo: PageInfo;
}

/**
 * Clamps a requested page size to `[1, 100]`, falling back to `20` when omitted or invalid.
 */
export function normalizePaginationLimit(limit?: number): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) {
    return PAGINATION_DEFAULTS.DEFAULT_LIMIT;
  }
  const truncated = Math.trunc(limit);
  if (truncated < PAGINATION_DEFAULTS.MIN_LIMIT) {
    return PAGINATION_DEFAULTS.MIN_LIMIT;
  }
  if (truncated > PAGINATION_DEFAULTS.MAX_LIMIT) {
    return PAGINATION_DEFAULTS.MAX_LIMIT;
  }
  return truncated;
}
