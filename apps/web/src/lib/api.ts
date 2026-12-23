import { API_PREFIX, type ApiErrorResponse } from '@pathly/shared';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? API_PREFIX;

export function buildApiUrl(path: string): string {
  const normalizedBase = API_BASE_URL.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export type { ApiErrorResponse };
