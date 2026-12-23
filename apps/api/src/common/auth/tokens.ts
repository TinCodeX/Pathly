import crypto from 'node:crypto';
import type { CookieOptions, Request } from 'express';
import type { ApiEnv } from '../../config/env';

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) {
    return {};
  }
  const cookies: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const name = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!name) {
      continue;
    }
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

export function extractSessionToken(req: Request, cookieName: string): string | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const value = cookies[cookieName];
  return value && value.length >= 16 ? value : null;
}

export function buildSessionCookieOptions(env: ApiEnv, expiresAt?: Date): CookieOptions {
  const options: CookieOptions = {
    httpOnly: true,
    sameSite: env.sessionCookieSameSite,
    secure: env.sessionCookieSecure,
    path: '/',
  };
  if (expiresAt) {
    options.expires = expiresAt;
    options.maxAge = Math.max(0, expiresAt.getTime() - Date.now());
  }
  return options;
}
