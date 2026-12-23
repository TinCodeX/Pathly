import fs from 'node:fs';
import path from 'node:path';

export interface WorkerEnv {
  nodeEnv: string;
  redisUrl: string;
  databaseUrl: string;
  concurrency: number;
}

const ENV_CANDIDATES = [
  path.resolve(__dirname, '../../../.env'), // from apps/worker/src/config or apps/worker/dist/config
  path.resolve(__dirname, '../../../../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];

let loaded = false;

export function loadRootEnv(): void {
  if (loaded) {
    return;
  }
  loaded = true;

  for (const candidate of ENV_CANDIDATES) {
    if (!fs.existsSync(candidate)) {
      continue;
    }
    if (typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(candidate);
      return;
    }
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

export function getWorkerEnv(): WorkerEnv {
  loadRootEnv();
  const parsedConcurrency = Number.parseInt(process.env.WORKER_CONCURRENCY ?? '5', 10);
  const concurrency =
    Number.isFinite(parsedConcurrency) && parsedConcurrency > 0 ? parsedConcurrency : 5;

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
    databaseUrl: process.env.DATABASE_URL ?? '',
    concurrency,
  };
}
