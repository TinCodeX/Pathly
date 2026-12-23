import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { getApiEnv } from '../../config/env';

// Must match apps/worker/src/jobs/registry.ts
const EMAIL_QUEUE_NAME = 'pathly-email';
const EMAIL_JOB_NAMES = {
  SEND_VERIFICATION: 'send-verification-email',
  SEND_PASSWORD_RESET: 'send-password-reset-email',
} as const;

interface EmailJobPayload {
  userId: string;
  authTokenId: string;
  idempotencyKey: string;
}

const DEFAULT_EMAIL_JOB_OPTIONS = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 5000,
  },
  removeOnComplete: 100,
  removeOnFail: 500,
};

@Injectable()
export class AuthQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(AuthQueueService.name);
  private readonly connection: Redis;
  private readonly emailQueue: Queue<EmailJobPayload>;

  constructor() {
    const { redisUrl } = getApiEnv();
    // BullMQ requires maxRetriesPerRequest: null on its Redis connection.
    this.connection = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      connectTimeout: 2000,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });

    this.connection.on('error', (error) => {
      this.logger.warn(`Auth queue Redis error: ${error.message}`);
    });

    this.emailQueue = new Queue<EmailJobPayload>(EMAIL_QUEUE_NAME, {
      connection: this.connection,
      defaultJobOptions: DEFAULT_EMAIL_JOB_OPTIONS,
    });
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.emailQueue.close();
    } catch {
      // ignore close errors on shutdown
    }
    if (this.connection.status !== 'end') {
      try {
        await this.connection.quit();
      } catch {
        this.connection.disconnect();
      }
    }
  }

  async enqueueVerificationEmail(userId: string, authTokenId: string): Promise<void> {
    await this.enqueueEmailJob(EMAIL_JOB_NAMES.SEND_VERIFICATION, {
      userId,
      authTokenId,
      idempotencyKey: `verify-${authTokenId}`,
    });
  }

  async enqueuePasswordResetEmail(userId: string, authTokenId: string): Promise<void> {
    await this.enqueueEmailJob(EMAIL_JOB_NAMES.SEND_PASSWORD_RESET, {
      userId,
      authTokenId,
      idempotencyKey: `reset-${authTokenId}`,
    });
  }

  private async enqueueEmailJob(
    name: (typeof EMAIL_JOB_NAMES)[keyof typeof EMAIL_JOB_NAMES],
    payload: EmailJobPayload,
  ): Promise<void> {
    try {
      if (
        this.connection.status === 'wait' ||
        this.connection.status === 'close' ||
        this.connection.status === 'end'
      ) {
        await this.connection.connect();
      }
      await this.emailQueue.add(name, payload, {
        jobId: payload.idempotencyKey,
      });
      this.logger.log(`Enqueued ${name} (key=${payload.idempotencyKey}).`);
    } catch (error) {
      // Never log raw emails, passwords, or auth tokens.
      this.logger.warn(
        `Failed to enqueue ${name} (key=${payload.idempotencyKey}): ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }
  }
}
