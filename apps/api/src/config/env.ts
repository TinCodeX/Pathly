import fs from 'node:fs';
import path from 'node:path';
import { SESSION_COOKIE_DEFAULT_NAME } from '@pathly/shared';

export type CookieSameSite = 'lax' | 'strict' | 'none';

export interface ApiEnv {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  sessionCookieName: string;
  sessionCookieSecure: boolean;
  sessionCookieSameSite: CookieSameSite;
  sessionTtlMs: number;
  emailVerificationTtlMs: number;
  passwordResetTtlMs: number;
  webOrigin: string;
}

const SAFE_ENV_CANDIDATES = [
  path.resolve(__dirname, '../../../../.env'), // from apps/api/dist/src/config or similar
  path.resolve(__dirname, '../../../.env'), // from apps/api/src/config or apps/api/dist/config
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];

let envLoaded = false;

export function loadRootEnv(): void {
  if (envLoaded) {
    return;
  }
  envLoaded = true;

  for (const candidate of SAFE_ENV_CANDIDATES) {
    if (!fs.existsSync(candidate)) {
      continue;
    }
    if (typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(candidate);
      return;
    }
    // Fallback parser for older Node versions (strips optional UTF-8 BOM).
    const raw = fs.readFileSync(candidate, 'utf8').replace(/^\uFEFF/, '');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
    return;
  }
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
}

function parseSameSite(raw: string | undefined): CookieSameSite {
  const normalized = raw?.trim().toLowerCase();
  if (normalized === 'strict' || normalized === 'none' || normalized === 'lax') {
    return normalized;
  }
  return 'lax';
}

export function getApiEnv(): ApiEnv {
  loadRootEnv();
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const port = parsePositiveInt(process.env.API_PORT, 4000);
  const webPort = process.env.WEB_PORT ?? '3000';
  const sessionTtlHours = parsePositiveInt(process.env.SESSION_TTL_HOURS, 24 * 7);
  const emailVerificationTtlHours = parsePositiveInt(process.env.EMAIL_VERIFY_TTL_HOURS, 24);
  const passwordResetTtlMinutes = parsePositiveInt(process.env.PASSWORD_RESET_TTL_MINUTES, 30);

  return {
    nodeEnv,
    port,
    databaseUrl: process.env.DATABASE_URL ?? '',
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    sessionCookieName: process.env.SESSION_COOKIE_NAME?.trim() || SESSION_COOKIE_DEFAULT_NAME,
    sessionCookieSecure: parseBoolean(process.env.SESSION_COOKIE_SECURE, nodeEnv === 'production'),
    sessionCookieSameSite: parseSameSite(process.env.SESSION_COOKIE_SAME_SITE),
    sessionTtlMs: sessionTtlHours * 60 * 60 * 1000,
    emailVerificationTtlMs: emailVerificationTtlHours * 60 * 60 * 1000,
    passwordResetTtlMs: passwordResetTtlMinutes * 60 * 1000,
    webOrigin: process.env.WEB_ORIGIN ?? `http://localhost:${webPort}`,
  };
}
