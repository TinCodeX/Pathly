import fs from 'node:fs';
import path from 'node:path';

export interface ApiEnv {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  sessionCookieName: string;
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

export function getApiEnv(): ApiEnv {
  loadRootEnv();
  const parsedPort = Number.parseInt(process.env.API_PORT ?? '4000', 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000;
  const webPort = process.env.WEB_PORT ?? '3000';

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port,
    databaseUrl: process.env.DATABASE_URL ?? '',
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    sessionCookieName: process.env.SESSION_COOKIE_NAME ?? 'pathly_session',
    webOrigin: process.env.WEB_ORIGIN ?? `http://localhost:${webPort}`,
  };
}
