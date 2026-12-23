import { API_PREFIX, type ApiErrorBody, type ApiErrorResponse } from '@pathly/shared';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? API_PREFIX;

export function buildApiUrl(path: string): string {
  const normalizedBase = API_BASE_URL.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!value || typeof value !== 'object' || !('error' in value)) {
    return false;
  }
  const err = (value as { error?: unknown }).error;
  return (
    typeof err === 'object' &&
    err !== null &&
    typeof (err as ApiErrorBody).message === 'string' &&
    typeof (err as ApiErrorBody).code === 'string'
  );
}

export type { ApiErrorBody, ApiErrorResponse };
