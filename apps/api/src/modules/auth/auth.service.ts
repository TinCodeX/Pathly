import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthTokenType, Role, UserStatus } from '@pathly/database';
import { ERROR_CODES, type PersistedRole, type UserStatus as SharedUserStatus } from '@pathly/shared';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { generateOpaqueToken, hashToken } from '../../common/auth/tokens';
import { PrismaService } from '../../common/database/prisma.service';
import { getApiEnv } from '../../config/env';
import { AuthQueueService } from './auth-queue.service';
import type {
  AuthUserResponseDto,
  LoginDto,
  PasswordResetConfirmDto,
  PasswordResetRequestDto,
  RegisterDto,
  VerifyEmailDto,
} from './dto/auth.dto';
import { hashPassword, verifyPassword } from './password';

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthSessionResult {
  user: AuthUserResponseDto;
  rawSessionToken: string;
  expiresAt: Date;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

function serializeUser(user: {
  id: string;
  email: string;
  fullName: string;
  status: string;
  emailVerifiedAt: Date | null;
  roles: string[];
}): AuthUserResponseDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    status: user.status as SharedUserStatus,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    roles: user.roles as PersistedRole[],
  };
}

@Injectable()
export class AuthService {
  private readonly env = getApiEnv();

  constructor(
    private readonly prisma: PrismaService,
    private readonly authQueue: AuthQueueService,
  ) {}

  async register(dto: RegisterDto, meta: RequestMeta): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'An account with this email already exists.',
        fields: { email: ['An account with this email already exists.'] },
      });
    }

    const passwordHash = await hashPassword(dto.password);
    const rawSessionToken = generateOpaqueToken();
    const sessionTokenHash = hashToken(rawSessionToken);
    const rawVerifyToken = generateOpaqueToken();
    const verifyTokenHash = hashToken(rawVerifyToken);
    const now = Date.now();
    const sessionExpiresAt = new Date(now + this.env.sessionTtlMs);
    const verifyExpiresAt = new Date(now + this.env.emailVerificationTtlMs);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            fullName: dto.fullName.trim(),
            passwordHash,
            status: UserStatus.ACTIVE,
          },
          select: {
            id: true,
            email: true,
            fullName: true,
            status: true,
            emailVerifiedAt: true,
          },
        });

        await tx.userRole.create({
          data: {
            userId: user.id,
            role: Role.STUDENT,
          },
        });

        await tx.studentProfile.create({
          data: {
            userId: user.id,
          },
        });

        const verifyToken = await tx.authToken.create({
          data: {
            userId: user.id,
            type: AuthTokenType.EMAIL_VERIFICATION,
            tokenHash: verifyTokenHash,
            expiresAt: verifyExpiresAt,
          },
          select: { id: true },
        });

        await tx.session.create({
          data: {
            userId: user.id,
            tokenHash: sessionTokenHash,
            expiresAt: sessionExpiresAt,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
          },
        });

        return { user, verifyTokenId: verifyToken.id };
      });

      await this.authQueue.enqueueVerificationEmail(created.user.id, created.verifyTokenId);

      return {
        user: serializeUser({ ...created.user, roles: [Role.STUDENT] }),
        rawSessionToken,
        expiresAt: sessionExpiresAt,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'An account with this email already exists.',
          fields: { email: ['An account with this email already exists.'] },
        });
      }
      throw error;
    }
  }

  async login(dto: LoginDto, meta: RequestMeta): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        passwordHash: true,
        status: true,
        emailVerifiedAt: true,
        roles: { select: { role: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid email or password.',
      });
    }

    const passwordValid = await verifyPassword(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid email or password.',
      });
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'This account is not active.',
      });
    }

    const rawSessionToken = generateOpaqueToken();
    const sessionTokenHash = hashToken(rawSessionToken);
    const expiresAt = new Date(Date.now() + this.env.sessionTtlMs);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sessionTokenHash,
        expiresAt,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    });

    return {
      user: serializeUser({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        status: user.status,
        emailVerifiedAt: user.emailVerifiedAt,
        roles: user.roles.map((r) => r.role),
      }),
      rawSessionToken,
      expiresAt,
    };
  }

  async logout(sessionId?: string): Promise<void> {
    if (!sessionId) {
      return;
    }
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<void> {
    const tokenHash = hashToken(dto.token);
    const now = new Date();

    const token = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        type: true,
        usedAt: true,
        expiresAt: true,
      },
    });

    if (
      !token ||
      token.type !== AuthTokenType.EMAIL_VERIFICATION ||
      token.usedAt !== null ||
      token.expiresAt <= now
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.BAD_REQUEST,
        message: 'Verification token is invalid or expired.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.authToken.updateMany({
        where: { id: token.id, usedAt: null },
        data: { usedAt: now },
      });
      if (updated.count !== 1) {
        throw new BadRequestException({
          code: ERROR_CODES.BAD_REQUEST,
          message: 'Verification token is invalid or expired.',
        });
      }

      await tx.user.updateMany({
        where: { id: token.userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: now },
      });
    });
  }

  async requestPasswordReset(dto: PasswordResetRequestDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true },
    });

    // Always return without leaking whether the email exists.
    if (!user || user.status !== UserStatus.ACTIVE) {
      return;
    }

    const rawResetToken = generateOpaqueToken();
    const tokenHash = hashToken(rawResetToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.env.passwordResetTtlMs);

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.authToken.updateMany({
        where: {
          userId: user.id,
          type: AuthTokenType.PASSWORD_RESET,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      return tx.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.PASSWORD_RESET,
          tokenHash,
          expiresAt,
        },
        select: { id: true },
      });
    });

    await this.authQueue.enqueuePasswordResetEmail(user.id, created.id);
  }

  async confirmPasswordReset(dto: PasswordResetConfirmDto): Promise<void> {
    const tokenHash = hashToken(dto.token);
    const now = new Date();

    const token = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        type: true,
        usedAt: true,
        expiresAt: true,
      },
    });

    if (
      !token ||
      token.type !== AuthTokenType.PASSWORD_RESET ||
      token.usedAt !== null ||
      token.expiresAt <= now
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.BAD_REQUEST,
        message: 'Password reset token is invalid or expired.',
      });
    }

    const passwordHash = await hashPassword(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.authToken.updateMany({
        where: { id: token.id, usedAt: null },
        data: { usedAt: now },
      });
      if (updated.count !== 1) {
        throw new BadRequestException({
          code: ERROR_CODES.BAD_REQUEST,
          message: 'Password reset token is invalid or expired.',
        });
      }

      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash },
      });

      // Revoke all existing sessions so stolen cookies cannot survive a password reset.
      await tx.session.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
  }

  me(user: AuthenticatedUser): AuthUserResponseDto {
    return serializeUser({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      roles: user.roles,
    });
  }
}
