import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { PrismaClient } from '@pathly/database';
import { getWorkerEnv } from './config/env';
import { processEmailJob } from './jobs/email.processor';
import {
  QUEUE_NAMES,
  type EmailJobName,
  type EmailJobPayload,
} from './jobs/registry';

async function bootstrap(): Promise<void> {
  const env = getWorkerEnv();
  const prisma = new PrismaClient();

  // BullMQ requires maxRetriesPerRequest: null on its Redis connection.
  const redis = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    connectTimeout: 5000,
  });

  redis.on('error', (error) => {
    console.error(`[worker] Redis connection error: ${error.message}`);
  });

  await redis.connect();
  const pong = await redis.ping();
  if (pong !== 'PONG') {
    throw new Error(`Unexpected Redis PING response: ${pong}`);
  }
  console.info('[worker] Connected to Redis (PING=PONG).');

  const emailWorker = new Worker<EmailJobPayload, { status: string }, EmailJobName>(
    QUEUE_NAMES.EMAIL,
    async (job) => processEmailJob(job, prisma),
    {
      connection: redis,
      concurrency: env.concurrency,
    },
  );

  emailWorker.on('ready', () => {
    console.info(`[worker] Listening on queue "${QUEUE_NAMES.EMAIL}" (concurrency=${env.concurrency}).`);
  });

  emailWorker.on('failed', (job, error) => {
    console.error(
      `[worker] Job failed queue=${QUEUE_NAMES.EMAIL} job=${job?.id ?? 'unknown'} err=${error.message}`,
    );
  });

  emailWorker.on('error', (error) => {
    console.error(`[worker] Worker error queue=${QUEUE_NAMES.EMAIL}: ${error.message}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.info(`[worker] Received ${signal}. Shutting down gracefully...`);

    try {
      await emailWorker.close();
      await redis.quit();
      await prisma.$disconnect();
      console.info('[worker] Shutdown complete.');
      process.exit(0);
    } catch (error) {
      console.error(
        `[worker] Error during shutdown: ${error instanceof Error ? error.message : String(error)}`,
      );
      redis.disconnect();
      await prisma.$disconnect().catch(() => undefined);
      process.exit(1);
    }
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap().catch((error) => {
  console.error(
    `[worker] Fatal startup error: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
