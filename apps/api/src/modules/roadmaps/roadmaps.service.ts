import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DifficultyLevel as PrismaDifficultyLevel,
  Prisma,
  RoadmapStatus as PrismaRoadmapStatus,
} from '@pathly/database';
import { ERROR_CODES } from '@pathly/shared';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { PrismaService } from '../../common/database/prisma.service';
import { buildPaginatedResponse, isContentEditor, resolveLimit } from '../../common/pagination';
import type { RoadmapDetailQueryDto, RoadmapsQueryDto } from './dto/roadmaps.dto';

@Injectable()
export class RoadmapsService {
  constructor(private readonly prisma: PrismaService) {}

  async listRoadmaps(query: RoadmapsQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);

    const statusFilter: PrismaRoadmapStatus | undefined = editor
      ? query.status === 'ALL'
        ? undefined
        : ((query.status ?? 'PUBLISHED') as PrismaRoadmapStatus)
      : 'PUBLISHED';

    const where: Prisma.RoadmapWhereInput = {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(query.difficulty ? { difficulty: query.difficulty as PrismaDifficultyLevel } : {}),
      ...(query.fieldSlug ? { field: { slug: query.fieldSlug } } : {}),
      ...(query.roleSlug ? { careerRole: { slug: query.roleSlug } } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.roadmap.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        difficulty: true,
        estimatedHours: true,
        status: true,
        field: { select: { id: true, slug: true, name: true } },
        careerRole: { select: { id: true, slug: true, title: true } },
        versions: {
          ...(editor ? {} : { where: { status: 'PUBLISHED' } }),
          orderBy: { versionNumber: 'desc' },
          take: 1,
          select: {
            id: true,
            versionNumber: true,
            status: true,
            publishedAt: true,
            _count: { select: { stages: true } },
          },
        },
      },
    });

    const mapped = rows.map((row) => {
      const latest = row.versions[0] ?? null;
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        difficulty: row.difficulty,
        estimatedHours: row.estimatedHours,
        status: row.status,
        field: row.field,
        careerRole: row.careerRole,
        latestVersion: latest
          ? {
              id: latest.id,
              versionNumber: latest.versionNumber,
              status: latest.status,
              publishedAt: latest.publishedAt?.toISOString() ?? null,
              stageCount: latest._count.stages,
            }
          : null,
      };
    });

    return buildPaginatedResponse(mapped, limit);
  }

  async getRoadmapBySlug(
    slug: string,
    query: RoadmapDetailQueryDto,
    user?: AuthenticatedUser,
  ) {
    const normalizedSlug = slug.trim().toLowerCase();
    const editor = isContentEditor(user);

    const roadmap = await this.prisma.roadmap.findUnique({
      where: { slug: normalizedSlug },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        difficulty: true,
        estimatedHours: true,
        status: true,
        field: { select: { id: true, slug: true, name: true } },
        careerRole: { select: { id: true, slug: true, title: true } },
        versions: {
          ...(editor ? {} : { where: { status: 'PUBLISHED' } }),
          orderBy: { versionNumber: 'desc' },
          select: {
            id: true,
            versionNumber: true,
            status: true,
            changelog: true,
            publishedAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!roadmap || (!editor && roadmap.status !== 'PUBLISHED')) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Roadmap not found.',
      });
    }

    let selectedVersionSummary = roadmap.versions[0];
    if (editor && query.version !== undefined) {
      selectedVersionSummary = roadmap.versions.find((v) => v.versionNumber === query.version);
    } else if (editor && query.includeDraft) {
      selectedVersionSummary =
        roadmap.versions.find((v) => v.status === 'DRAFT') ?? roadmap.versions[0];
    } else {
      selectedVersionSummary =
        roadmap.versions.find((v) => v.status === 'PUBLISHED') ??
        (editor ? roadmap.versions[0] : undefined);
    }

    if (!selectedVersionSummary) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Requested roadmap version not found.',
      });
    }

    const stages = await this.prisma.stage.findMany({
      where: { roadmapVersionId: selectedVersionSummary.id },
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
        skills: {
          select: { skill: { select: { id: true, slug: true, name: true } } },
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
    });

    return {
      id: roadmap.id,
      slug: roadmap.slug,
      title: roadmap.title,
      description: roadmap.description,
      difficulty: roadmap.difficulty,
      estimatedHours: roadmap.estimatedHours,
      status: roadmap.status,
      field: roadmap.field,
      careerRole: roadmap.careerRole,
      version: {
        id: selectedVersionSummary.id,
        versionNumber: selectedVersionSummary.versionNumber,
        status: selectedVersionSummary.status,
        changelog: selectedVersionSummary.changelog,
        publishedAt: selectedVersionSummary.publishedAt?.toISOString() ?? null,
        createdAt: selectedVersionSummary.createdAt.toISOString(),
        stages: stages.map((stage) => ({
          id: stage.id,
          key: stage.key,
          position: stage.position,
          title: stage.title,
          description: stage.description,
          estimatedHours: stage.estimatedHours,
          prerequisites: stage.prerequisites.map((p) => p.prerequisiteStage),
          skills: stage.skills.map((s) => s.skill),
          activities: stage.activities,
        })),
      },
      ...(editor
        ? {
            versions: roadmap.versions.map((v) => ({
              id: v.id,
              versionNumber: v.versionNumber,
              status: v.status,
              publishedAt: v.publishedAt?.toISOString() ?? null,
            })),
          }
        : {}),
    };
  }
}
