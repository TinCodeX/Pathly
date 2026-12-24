import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EnrollmentStatus as PrismaEnrollmentStatus, Prisma } from '@pathly/database';
import { ERROR_CODES, calculateProgress } from '@pathly/shared';
import { PrismaService } from '../../common/database/prisma.service';
import {
  assertUuid,
  buildPaginatedResponse,
  isPrismaError,
  resolveLimit,
} from '../../common/pagination';
import type {
  CreateEnrollmentDto,
  EnrollmentsQueryDto,
  ToggleActivityCompletionDto,
} from './dto/progress.dto';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async createEnrollment(userId: string, dto: CreateEnrollmentDto) {
    if (!dto.roadmapId && !dto.roadmapSlug) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Provide either roadmapId or roadmapSlug.',
      });
    }

    const roadmap = await this.prisma.roadmap.findFirst({
      where: dto.roadmapId
        ? { id: dto.roadmapId }
        : { slug: dto.roadmapSlug },
      select: {
        id: true,
        slug: true,
        status: true,
        versions: {
          where: { status: 'PUBLISHED' },
          orderBy: { versionNumber: 'desc' },
          take: 1,
          select: { id: true, versionNumber: true },
        },
      },
    });

    if (!roadmap || roadmap.status !== 'PUBLISHED') {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published roadmap not found.',
      });
    }

    const publishedVersion = roadmap.versions[0];
    if (!publishedVersion) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'This roadmap does not have a published version available for enrollment.',
      });
    }

    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_roadmapId: { userId, roadmapId: roadmap.id } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'You are already enrolled in this roadmap.',
      });
    }

    try {
      const enrollment = await this.prisma.enrollment.create({
        data: {
          userId,
          roadmapId: roadmap.id,
          roadmapVersionId: publishedVersion.id,
          status: 'ACTIVE',
        },
        select: { id: true },
      });

      return this.getEnrollmentById(userId, enrollment.id);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'You are already enrolled in this roadmap.',
        });
      }
      throw error;
    }
  }

  async listEnrollments(userId: string, query: EnrollmentsQueryDto) {
    const limit = resolveLimit(query.limit);
    const where: Prisma.EnrollmentWhereInput = {
      userId,
      ...(query.status ? { status: query.status as PrismaEnrollmentStatus } : {}),
    };

    const rows = await this.prisma.enrollment.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ lastActivityAt: 'desc' }, { enrolledAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        status: true,
        enrolledAt: true,
        completedAt: true,
        lastActivityAt: true,
        roadmap: {
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            difficulty: true,
            estimatedHours: true,
            field: { select: { id: true, slug: true, name: true } },
          },
        },
        roadmapVersion: {
          select: {
            id: true,
            versionNumber: true,
            status: true,
            stages: {
              select: {
                id: true,
                key: true,
                activities: {
                  select: { key: true, isRequired: true },
                },
              },
            },
          },
        },
        activityCompletions: {
          select: { activityKey: true },
        },
        stageCompletions: {
          select: { stageKey: true },
        },
      },
    });

    const mapped = rows.map((row) => {
      const completedKeys = new Set(row.activityCompletions.map((c) => c.activityKey));
      const allActivities = row.roadmapVersion.stages.flatMap((stage) =>
        stage.activities.map((activity) => ({
          key: activity.key,
          isRequired: activity.isRequired,
          completed: completedKeys.has(activity.key),
        })),
      );
      const progress = calculateProgress(allActivities);

      return {
        id: row.id,
        status: row.status,
        enrolledAt: row.enrolledAt.toISOString(),
        completedAt: row.completedAt?.toISOString() ?? null,
        lastActivityAt: row.lastActivityAt?.toISOString() ?? null,
        roadmap: row.roadmap,
        version: {
          id: row.roadmapVersion.id,
          versionNumber: row.roadmapVersion.versionNumber,
          status: row.roadmapVersion.status,
          stageCount: row.roadmapVersion.stages.length,
        },
        completedStageCount: row.stageCompletions.length,
        progress,
      };
    });

    return buildPaginatedResponse(mapped, limit);
  }

  async getEnrollmentById(userId: string, enrollmentId: string) {
    assertUuid(enrollmentId, 'Enrollment ID');

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        userId: true,
        status: true,
        enrolledAt: true,
        completedAt: true,
        lastActivityAt: true,
        roadmap: {
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            difficulty: true,
            estimatedHours: true,
            field: { select: { id: true, slug: true, name: true } },
            careerRole: { select: { id: true, slug: true, title: true } },
          },
        },
        roadmapVersion: {
          select: {
            id: true,
            versionNumber: true,
            status: true,
            changelog: true,
            publishedAt: true,
            stages: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                key: true,
                position: true,
                title: true,
                description: true,
                estimatedHours: true,
                prerequisites: {
                  select: {
                    prerequisiteStage: {
                      select: { id: true, key: true, title: true, position: true },
                    },
                  },
                },
                activities: {
                  orderBy: { position: 'asc' },
                  select: {
                    id: true,
                    key: true,
                    position: true,
                    title: true,
                    description: true,
                    type: true,
                    isRequired: true,
                    estimatedMinutes: true,
                    externalUrl: true,
                    instructions: true,
                    resource: {
                      select: {
                        id: true,
                        title: true,
                        url: true,
                        provider: true,
                        type: true,
                        costType: true,
                        verificationStatus: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        activityCompletions: {
          select: {
            activityKey: true,
            completedAt: true,
            notes: true,
          },
        },
        stageCompletions: {
          select: {
            stageKey: true,
            completedAt: true,
          },
        },
      },
    });

    if (!enrollment || enrollment.userId !== userId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Enrollment not found.',
      });
    }

    const completionByKey = new Map(
      enrollment.activityCompletions.map((c) => [
        c.activityKey,
        { completedAt: c.completedAt.toISOString(), notes: c.notes },
      ]),
    );
    const completedStageMap = new Map(
      enrollment.stageCompletions.map((s) => [s.stageKey, s.completedAt.toISOString()]),
    );

    const allActivityInputs: { key: string; isRequired: boolean; completed: boolean }[] = [];

    const stages = enrollment.roadmapVersion.stages.map((stage) => {
      const activities = stage.activities.map((activity) => {
        const completion = completionByKey.get(activity.key) ?? null;
        const completed = completion !== null;
        allActivityInputs.push({
          key: activity.key,
          isRequired: activity.isRequired,
          completed,
        });
        return {
          ...activity,
          completed,
          completedAt: completion?.completedAt ?? null,
          notes: completion?.notes ?? null,
        };
      });

      const stageProgress = calculateProgress(
        activities.map((a) => ({
          key: a.key,
          isRequired: a.isRequired,
          completed: a.completed,
        })),
      );
      const prerequisites = stage.prerequisites.map((p) => ({
        ...p.prerequisiteStage,
        completed: completedStageMap.has(p.prerequisiteStage.key),
      }));
      const unlocked = prerequisites.every((p) => p.completed);

      return {
        id: stage.id,
        key: stage.key,
        position: stage.position,
        title: stage.title,
        description: stage.description,
        estimatedHours: stage.estimatedHours,
        prerequisites,
        unlocked,
        completed: completedStageMap.has(stage.key),
        completedAt: completedStageMap.get(stage.key) ?? null,
        progress: stageProgress,
        activities,
      };
    });

    const overallProgress = calculateProgress(allActivityInputs);

    return {
      id: enrollment.id,
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      completedAt: enrollment.completedAt?.toISOString() ?? null,
      lastActivityAt: enrollment.lastActivityAt?.toISOString() ?? null,
      roadmap: enrollment.roadmap,
      version: {
        id: enrollment.roadmapVersion.id,
        versionNumber: enrollment.roadmapVersion.versionNumber,
        status: enrollment.roadmapVersion.status,
        changelog: enrollment.roadmapVersion.changelog,
        publishedAt: enrollment.roadmapVersion.publishedAt?.toISOString() ?? null,
      },
      progress: overallProgress,
      stages,
    };
  }

  async toggleActivityCompletion(
    userId: string,
    enrollmentId: string,
    dto: ToggleActivityCompletionDto,
  ) {
    assertUuid(enrollmentId, 'Enrollment ID');

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        userId: true,
        status: true,
        completedAt: true,
        roadmapVersionId: true,
      },
    });

    if (!enrollment || enrollment.userId !== userId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Enrollment not found.',
      });
    }

    if (enrollment.status === 'DROPPED') {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'Cannot update progress for a dropped enrollment.',
      });
    }

    const stages = await this.prisma.stage.findMany({
      where: { roadmapVersionId: enrollment.roadmapVersionId },
      select: {
        id: true,
        key: true,
        activities: {
          select: { id: true, key: true, isRequired: true },
        },
      },
    });

    let matchedStage: (typeof stages)[number] | undefined;
    let matchedActivity: { id: string; key: string; isRequired: boolean } | undefined;
    for (const stage of stages) {
      const found = stage.activities.find((a) => a.key === dto.activityKey);
      if (found) {
        matchedStage = stage;
        matchedActivity = found;
        break;
      }
    }

    if (!matchedStage || !matchedActivity) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Activity key does not exist in this enrollment roadmap version.',
      });
    }

    const now = new Date();
    const targetStage = matchedStage;
    const targetActivity = matchedActivity;

    await this.prisma.$transaction(async (tx) => {
      if (dto.completed) {
        await tx.activityCompletion.upsert({
          where: {
            enrollmentId_activityKey: {
              enrollmentId: enrollment.id,
              activityKey: targetActivity.key,
            },
          },
          update: {
            stageKey: targetStage.key,
            stageActivityId: targetActivity.id,
            ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
          },
          create: {
            enrollmentId: enrollment.id,
            stageKey: targetStage.key,
            activityKey: targetActivity.key,
            stageActivityId: targetActivity.id,
            completedAt: now,
            notes: dto.notes ?? null,
          },
        });
      } else {
        await tx.activityCompletion.deleteMany({
          where: {
            enrollmentId: enrollment.id,
            activityKey: targetActivity.key,
          },
        });
      }

      const currentCompletions = await tx.activityCompletion.findMany({
        where: { enrollmentId: enrollment.id },
        select: { activityKey: true },
      });
      const completedKeys = new Set(currentCompletions.map((c) => c.activityKey));

      // Recompute stage completion for the affected stage.
      const stageProgress = calculateProgress(
        targetStage.activities.map((a) => ({
          key: a.key,
          isRequired: a.isRequired,
          completed: completedKeys.has(a.key),
        })),
      );

      if (stageProgress.isComplete) {
        await tx.stageCompletion.upsert({
          where: {
            enrollmentId_stageKey: {
              enrollmentId: enrollment.id,
              stageKey: targetStage.key,
            },
          },
          update: { stageId: targetStage.id },
          create: {
            enrollmentId: enrollment.id,
            stageKey: targetStage.key,
            stageId: targetStage.id,
            completedAt: now,
          },
        });
      } else {
        await tx.stageCompletion.deleteMany({
          where: {
            enrollmentId: enrollment.id,
            stageKey: targetStage.key,
          },
        });
      }

      // Recompute overall enrollment completion state via @pathly/shared calculateProgress.
      const allInputs = stages.flatMap((stage) =>
        stage.activities.map((a) => ({
          key: a.key,
          isRequired: a.isRequired,
          completed: completedKeys.has(a.key),
        })),
      );
      const overallProgress = calculateProgress(allInputs);

      const nextStatus: PrismaEnrollmentStatus = overallProgress.isComplete
        ? 'COMPLETED'
        : enrollment.status === 'COMPLETED'
          ? 'ACTIVE'
          : enrollment.status;

      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: {
          status: nextStatus,
          completedAt: overallProgress.isComplete ? (enrollment.completedAt ?? now) : null,
          lastActivityAt: now,
        },
      });
    });

    return this.getEnrollmentById(userId, enrollment.id);
  }
}
