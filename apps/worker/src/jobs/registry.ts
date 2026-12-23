import type { JobsOptions } from 'bullmq';

// Typed queue & job registry for Pathly R1 background work.
// Note: Object storage jobs (S3/MinIO) are intentionally deferred to R2.

export const QUEUE_NAMES = {
  EMAIL: 'pathly-email',
  MAINTENANCE: 'pathly-maintenance',
} as const;
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

export const EMAIL_JOB_NAMES = {
  SEND_VERIFICATION: 'send-verification-email',
  SEND_PASSWORD_RESET: 'send-password-reset-email',
} as const;
export type EmailJobName = (typeof EMAIL_JOB_NAMES)[keyof typeof EMAIL_JOB_NAMES];

export interface SendVerificationEmailPayload {
  userId: string;
  authTokenId: string;
  idempotencyKey: string;
}

export interface SendPasswordResetEmailPayload {
  userId: string;
  authTokenId: string;
  idempotencyKey: string;
}

export type EmailJobPayloadMap = {
  [EMAIL_JOB_NAMES.SEND_VERIFICATION]: SendVerificationEmailPayload;
  [EMAIL_JOB_NAMES.SEND_PASSWORD_RESET]: SendPasswordResetEmailPayload;
};

export type EmailJobPayload = EmailJobPayloadMap[EmailJobName];

export interface JobQueueRegistry {
  [QUEUE_NAMES.EMAIL]: {
    jobNames: EmailJobName;
    payload: EmailJobPayload;
  };
  [QUEUE_NAMES.MAINTENANCE]: {
    jobNames: string;
    payload: Record<string, unknown>;
  };
}

export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 5000,
  },
  removeOnComplete: 100,
  removeOnFail: 500,
};
