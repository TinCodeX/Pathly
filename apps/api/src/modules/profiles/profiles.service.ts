import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AcademicLevel as PrismaAcademicLevel,
  SkillProficiency as PrismaSkillProficiency,
  UserStatus,
} from '@pathly/database';
import { ERROR_CODES } from '@pathly/shared';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../admin-audit/audit.service';
import type { UpdateMeDto } from './dto/profile.dto';

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getUserWithProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        emailVerifiedAt: true,
        deletionRequestedAt: true,
        createdAt: true,
        roles: { select: { role: true } },
        studentProfile: {
          select: {
            id: true,
            universityId: true,
            major: true,
            academicLevel: true,
            graduationYear: true,
            bio: true,
            weeklyHoursGoal: true,
            preferredLanguage: true,
            onboardingCompletedAt: true,
            university: {
              select: { id: true, name: true, country: true, city: true },
            },
            skills: {
              select: {
                proficiency: true,
                skill: { select: { id: true, slug: true, name: true, category: true } },
              },
              orderBy: { skill: { name: 'asc' } },
            },
            interests: {
              select: {
                priority: true,
                field: { select: { id: true, slug: true, name: true, parentId: true } },
              },
              orderBy: [{ priority: 'desc' }, { field: { name: 'asc' } }],
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'User not found.',
      });
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        status: user.status,
        emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
        deletionRequestedAt: user.deletionRequestedAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
        roles: user.roles.map((r) => r.role),
      },
      profile: user.studentProfile
        ? {
            id: user.studentProfile.id,
            universityId: user.studentProfile.universityId,
            university: user.studentProfile.university,
            major: user.studentProfile.major,
            academicLevel: user.studentProfile.academicLevel,
            graduationYear: user.studentProfile.graduationYear,
            bio: user.studentProfile.bio,
            weeklyHoursGoal: user.studentProfile.weeklyHoursGoal,
            preferredLanguage: user.studentProfile.preferredLanguage,
            onboardingCompletedAt:
              user.studentProfile.onboardingCompletedAt?.toISOString() ?? null,
            skills: user.studentProfile.skills.map((s) => ({
              ...s.skill,
              proficiency: s.proficiency,
            })),
            interests: user.studentProfile.interests.map((i) => ({
              ...i.field,
              priority: i.priority,
            })),
          }
        : null,
    };
  }

  async updateUserAndProfile(userId: string, dto: UpdateMeDto) {
    if (dto.universityId !== undefined && dto.universityId !== null) {
      const uni = await this.prisma.university.findUnique({
        where: { id: dto.universityId },
        select: { id: true },
      });
      if (!uni) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Selected university does not exist.',
          fields: { universityId: ['Selected university does not exist.'] },
        });
      }
    }

    const dedupedSkills = dto.skills
      ? [...new Map(dto.skills.map((s) => [s.skillId, s])).values()]
      : undefined;
    const dedupedInterests = dto.interests
      ? [...new Map(dto.interests.map((i) => [i.fieldId, i])).values()]
      : undefined;

    if (dedupedSkills && dedupedSkills.length > 0) {
      const ids = dedupedSkills.map((s) => s.skillId);
      const count = await this.prisma.skill.count({ where: { id: { in: ids } } });
      if (count !== ids.length) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'One or more selected skills do not exist.',
          fields: { skills: ['One or more selected skills do not exist.'] },
        });
      }
    }

    if (dedupedInterests && dedupedInterests.length > 0) {
      const ids = dedupedInterests.map((i) => i.fieldId);
      const count = await this.prisma.technologyField.count({ where: { id: { in: ids } } });
      if (count !== ids.length) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'One or more selected fields do not exist.',
          fields: { interests: ['One or more selected fields do not exist.'] },
        });
      }
    }

    await this.prisma.$transaction(async (tx) => {
      // Never touch roles, status, email, emailVerifiedAt, or passwordHash here.
      if (dto.fullName !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { fullName: dto.fullName },
        });
      }

      const existingProfile = await tx.studentProfile.findUnique({
        where: { userId },
        select: { id: true, onboardingCompletedAt: true },
      });

      const profileData = {
        ...(dto.universityId !== undefined ? { universityId: dto.universityId } : {}),
        ...(dto.major !== undefined ? { major: dto.major } : {}),
        ...(dto.academicLevel !== undefined
          ? { academicLevel: dto.academicLevel as PrismaAcademicLevel | null }
          : {}),
        ...(dto.graduationYear !== undefined ? { graduationYear: dto.graduationYear } : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
        ...(dto.weeklyHoursGoal !== undefined ? { weeklyHoursGoal: dto.weeklyHoursGoal } : {}),
        ...(dto.preferredLanguage !== undefined ? { preferredLanguage: dto.preferredLanguage } : {}),
        ...(dto.completeOnboarding && !existingProfile?.onboardingCompletedAt
          ? { onboardingCompletedAt: new Date() }
          : {}),
      };

      const profile = existingProfile
        ? await tx.studentProfile.update({
            where: { id: existingProfile.id },
            data: profileData,
            select: { id: true },
          })
        : await tx.studentProfile.create({
            data: { userId, ...profileData },
            select: { id: true },
          });

      if (dedupedSkills !== undefined) {
        await tx.studentSkill.deleteMany({ where: { studentProfileId: profile.id } });
        if (dedupedSkills.length > 0) {
          await tx.studentSkill.createMany({
            data: dedupedSkills.map((s) => ({
              studentProfileId: profile.id,
              skillId: s.skillId,
              proficiency: (s.proficiency ?? 'BEGINNER') as PrismaSkillProficiency,
            })),
          });
        }
      }

      if (dedupedInterests !== undefined) {
        await tx.studentInterest.deleteMany({ where: { studentProfileId: profile.id } });
        if (dedupedInterests.length > 0) {
          await tx.studentInterest.createMany({
            data: dedupedInterests.map((i) => ({
              studentProfileId: profile.id,
              fieldId: i.fieldId,
              priority: i.priority ?? 0,
            })),
          });
        }
      }
    });

    return this.getUserWithProfile(userId);
  }

  async requestAccountDeletion(userId: string): Promise<{ deletionRequestedAt: string }> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          status: UserStatus.PENDING_DELETION,
          deletionRequestedAt: now,
        },
        select: { id: true, email: true },
      });
      await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.audit.record(
        {
          actor: { id: updated.id, email: updated.email },
          action: 'USER_DELETION_REQUESTED',
          entityType: 'User',
          entityId: updated.id,
          metadata: { status: UserStatus.PENDING_DELETION },
        },
        tx,
      );
    });
    return { deletionRequestedAt: now.toISOString() };
  }
}
