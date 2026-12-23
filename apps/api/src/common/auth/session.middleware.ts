import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import { UserStatus, type PersistedRole } from '@pathly/shared';
import { getApiEnv } from '../../config/env';
import { PrismaService } from '../database/prisma.service';
import type { RequestWithAuth } from './authenticated-request';
import { extractSessionToken, hashToken } from './tokens';

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SessionMiddleware.name);
  private readonly cookieName = getApiEnv().sessionCookieName;

  constructor(private readonly prisma: PrismaService) {}

  async use(req: RequestWithAuth, _res: Response, next: NextFunction): Promise<void> {
    const rawToken = extractSessionToken(req, this.cookieName);
    if (!rawToken) {
      next();
      return;
    }

    try {
      const tokenHash = hashToken(rawToken);
      const now = new Date();
      const session = await this.prisma.session.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              status: true,
              emailVerifiedAt: true,
              roles: {
                select: { role: true },
              },
            },
          },
        },
      });

      if (
        session &&
        session.revokedAt === null &&
        session.expiresAt > now &&
        session.user.status === UserStatus.ACTIVE
      ) {
        req.auth = {
          user: {
            id: session.user.id,
            email: session.user.email,
            fullName: session.user.fullName,
            status: session.user.status as UserStatus,
            emailVerifiedAt: session.user.emailVerifiedAt,
            roles: session.user.roles.map((r) => r.role as PersistedRole),
          },
          session: {
            id: session.id,
            expiresAt: session.expiresAt,
          },
        };
      }
    } catch (error) {
      // Fail closed (leave req.auth undefined) without breaking public endpoints like /health.
      this.logger.warn(
        `Session lookup failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }

    next();
  }
}
