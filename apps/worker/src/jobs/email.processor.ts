import type { Job } from 'bullmq';
import type { PrismaClient } from '@pathly/database';
import { EMAIL_JOB_NAMES, type EmailJobName, type EmailJobPayload } from './registry';

/**
 * Placeholder idempotent email processor for R1 verification and password-reset flows.
 * Intentionally avoids logging sensitive raw email addresses, passwords, or auth tokens.
 */
export async function processEmailJob(
  job: Job<EmailJobPayload, { status: string }, EmailJobName>,
  prisma: PrismaClient,
): Promise<{ status: 'skipped' | 'placeholder-sent' }> {
  const { userId, authTokenId, idempotencyKey } = job.data;

  // Verify the referenced single-use token is still valid and unused so retries stay safe.
  const token = await prisma.authToken.findUnique({
    where: { id: authTokenId },
    select: { id: true, userId: true, usedAt: true, expiresAt: true },
  });

  if (!token || token.userId !== userId || token.usedAt !== null || token.expiresAt <= new Date()) {
    console.info(
      `[worker:email] Skipped job=${job.id} name=${job.name} key=${idempotencyKey} (token missing, used, or expired)`,
    );
    return { status: 'skipped' };
  }

  switch (job.name) {
    case EMAIL_JOB_NAMES.SEND_VERIFICATION:
    case EMAIL_JOB_NAMES.SEND_PASSWORD_RESET:
      // Delivery provider wiring lands in M1; this stub keeps the queue contract retry-safe.
      console.info(
        `[worker:email] Processed placeholder job=${job.id} name=${job.name} userId=${userId} key=${idempotencyKey}`,
      );
      return { status: 'placeholder-sent' };
    default:
      console.warn(`[worker:email] Unknown job name=${String(job.name)} job=${job.id}`);
      return { status: 'skipped' };
  }
}
