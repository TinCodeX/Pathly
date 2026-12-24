import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityType as PrismaActivityType,
  DifficultyLevel as PrismaDifficultyLevel,
  Prisma,
  RoadmapStatus as PrismaRoadmapStatus,
} from '@pathly/database';
import { ERROR_CODES, type ActivityType } from '@pathly/shared';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../admin-audit/audit.service';
import {
  assertUuid,
  buildPaginatedResponse,
  isContentEditor,
  isPrismaError,
  resolveLimit,
} from '../../common/pagination';
import type {
  AddStagePrerequisiteDto,
  CreateRoadmapDto,
  CreateRoadmapVersionDto,
  CreateStageActivityDto,
  CreateStageDto,
  RoadmapDetailQueryDto,
  RoadmapsQueryDto,
  UpdateRoadmapDto,
  UpdateRoadmapVersionDto,
  UpdateStageActivityDto,
  UpdateStageDto,
} from './dto/roadmaps.dto';

function hasReachablePath(
  adjacency: Map<string, string[]>,
  startId: string,
  targetId: string,
): boolean {
  const visited = new Set<string>();
  const stack: string[] = [startId];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || visited.has(current)) continue;
    if (current === targetId) return true;
    visited.add(current);
    const neighbors = adjacency.get(current);
    if (neighbors) {
      for (const next of neighbors) {
        if (!visited.has(next)) {
          stack.push(next);
        }
      }
    }
  }
  return false;
}

function detectGraphCycle(edges: readonly { stageId: string; prerequisiteStageId: string }[]): boolean {
  const adjacency = new Map<string, string[]>();
  const nodes = new Set<string>();
  for (const edge of edges) {
    nodes.add(edge.stageId);
    nodes.add(edge.prerequisiteStageId);
    const list = adjacency.get(edge.stageId) ?? [];
    list.push(edge.prerequisiteStageId);
    adjacency.set(edge.stageId, list);
  }

  // 0 = unvisited, 1 = visiting, 2 = visited
  const state = new Map<string, 0 | 1 | 2>();
  const visit = (node: string): boolean => {
    state.set(node, 1);
    const nextList = adjacency.get(node);
    if (nextList) {
      for (const next of nextList) {
        const nextState = state.get(next) ?? 0;
        if (nextState === 1) return true;
        if (nextState === 0 && visit(next)) return true;
      }
    }
    state.set(node, 2);
    return false;
  };

  for (const node of nodes) {
    if ((state.get(node) ?? 0) === 0 && visit(node)) {
      return true;
    }
  }
  return false;
}

@Injectable()
export class RoadmapsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) { }

  // ==========================================================================
  // Public / Editor Read Endpoints
  // ==========================================================================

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

  // ==========================================================================
  // Editor Authoring & Publishing Endpoints
  // ==========================================================================

  private assertDraftVersion(status: PrismaRoadmapStatus): void {
    if (status !== 'DRAFT') {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'Only DRAFT roadmap versions can be modified.',
      });
    }
  }

  private async validateActivityTarget(
    type: ActivityType | PrismaActivityType,
    resourceId: string | null,
    externalUrl: string | null,
  ): Promise<void> {
    if (type === 'RESOURCE') {
      if (!resourceId || externalUrl !== null) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'RESOURCE activities must specify resourceId and omit externalUrl.',
        });
      }
      const resource = await this.prisma.learningResource.findUnique({
        where: { id: resourceId },
        select: { id: true },
      });
      if (!resource) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Referenced learning resource does not exist.',
          fields: { resourceId: ['Referenced learning resource does not exist.'] },
        });
      }
      return;
    }

    if (type === 'EXTERNAL_TASK') {
      if (resourceId !== null || !externalUrl) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'EXTERNAL_TASK activities must specify externalUrl and omit resourceId.',
        });
      }
      return;
    }

    if (type === 'MILESTONE_CHECK' && resourceId !== null) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'MILESTONE_CHECK activities must omit resourceId.',
      });
    }
  }

  async createRoadmap(dto: CreateRoadmapDto, actor: AuthenticatedUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const roadmap = await tx.roadmap.create({
          data: {
            slug: dto.slug,
            title: dto.title,
            description: dto.description ?? null,
            fieldId: dto.fieldId ?? null,
            careerRoleId: dto.careerRoleId ?? null,
            difficulty: (dto.difficulty ?? 'BEGINNER') as PrismaDifficultyLevel,
            estimatedHours: dto.estimatedHours ?? null,
            status: 'DRAFT',
            createdById: actor.id,
          },
        });

        let initialVersion = null;
        if (dto.createInitialVersion !== false) {
          initialVersion = await tx.roadmapVersion.create({
            data: {
              roadmapId: roadmap.id,
              versionNumber: 1,
              status: 'DRAFT',
              changelog: dto.initialChangelog ?? 'Initial draft version.',
              createdById: actor.id,
            },
          });
        }

        return { ...roadmap, initialVersion };
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'A roadmap with this slug already exists.',
          fields: { slug: ['A roadmap with this slug already exists.'] },
        });
      }
      if (isPrismaError(error, 'P2003')) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Referenced fieldId or careerRoleId does not exist.',
        });
      }
      throw error;
    }
  }

  async updateRoadmap(id: string, dto: UpdateRoadmapDto, actor?: AuthenticatedUser) {
    assertUuid(id, 'Roadmap ID');
    try {
      const updated = await this.prisma.roadmap.update({
        where: { id },
        data: {
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.fieldId !== undefined ? { fieldId: dto.fieldId } : {}),
          ...(dto.careerRoleId !== undefined ? { careerRoleId: dto.careerRoleId } : {}),
          ...(dto.difficulty !== undefined
            ? { difficulty: dto.difficulty as PrismaDifficultyLevel }
            : {}),
          ...(dto.estimatedHours !== undefined ? { estimatedHours: dto.estimatedHours } : {}),
          ...(dto.status !== undefined ? { status: dto.status as PrismaRoadmapStatus } : {}),
        },
      });
      if (dto.status === 'ARCHIVED') {
        await this.audit.record({
          actor: actor ? { id: actor.id, email: actor.email } : null,
          action: 'ROADMAP_ARCHIVED',
          entityType: 'Roadmap',
          entityId: updated.id,
          metadata: { slug: updated.slug },
        });
      }
      return updated;
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'A roadmap with this slug already exists.',
        });
      }
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException({
          code: ERROR_CODES.NOT_FOUND,
          message: 'Roadmap not found.',
        });
      }
      throw error;
    }
  }

  async createVersion(roadmapId: string, dto: CreateRoadmapVersionDto, actor: AuthenticatedUser) {
    assertUuid(roadmapId, 'Roadmap ID');
    const roadmap = await this.prisma.roadmap.findUnique({
      where: { id: roadmapId },
      select: { id: true },
    });
    if (!roadmap) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Roadmap not found.',
      });
    }

    const latest = await this.prisma.roadmapVersion.findFirst({
      where: { roadmapId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });
    const nextVersionNumber = (latest?.versionNumber ?? 0) + 1;

    try {
      return await this.prisma.roadmapVersion.create({
        data: {
          roadmapId,
          versionNumber: nextVersionNumber,
          status: 'DRAFT',
          changelog: dto.changelog ?? null,
          createdById: actor.id,
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Version number conflict; please retry.',
        });
      }
      throw error;
    }
  }

  async updateVersion(versionId: string, dto: UpdateRoadmapVersionDto) {
    assertUuid(versionId, 'Version ID');
    const version = await this.prisma.roadmapVersion.findUnique({
      where: { id: versionId },
      select: { id: true, status: true },
    });
    if (!version) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Roadmap version not found.',
      });
    }
    this.assertDraftVersion(version.status);

    return this.prisma.roadmapVersion.update({
      where: { id: versionId },
      data: {
        ...(dto.changelog !== undefined ? { changelog: dto.changelog } : {}),
      },
    });
  }

  async createStage(versionId: string, dto: CreateStageDto) {
    assertUuid(versionId, 'Version ID');
    const version = await this.prisma.roadmapVersion.findUnique({
      where: { id: versionId },
      select: { id: true, status: true },
    });
    if (!version) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Roadmap version not found.',
      });
    }
    this.assertDraftVersion(version.status);

    try {
      return await this.prisma.stage.create({
        data: {
          roadmapVersionId: versionId,
          key: dto.key,
          position: dto.position,
          title: dto.title,
          description: dto.description ?? null,
          estimatedHours: dto.estimatedHours ?? null,
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Stage key or position already exists in this roadmap version.',
        });
      }
      throw error;
    }
  }

  async updateStage(stageId: string, dto: UpdateStageDto) {
    assertUuid(stageId, 'Stage ID');
    const stage = await this.prisma.stage.findUnique({
      where: { id: stageId },
      include: { roadmapVersion: { select: { status: true } } },
    });
    if (!stage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage not found.',
      });
    }
    this.assertDraftVersion(stage.roadmapVersion.status);

    try {
      return await this.prisma.stage.update({
        where: { id: stageId },
        data: {
          ...(dto.position !== undefined ? { position: dto.position } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.estimatedHours !== undefined ? { estimatedHours: dto.estimatedHours } : {}),
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Stage position already exists in this roadmap version.',
        });
      }
      throw error;
    }
  }

  async deleteStage(stageId: string) {
    assertUuid(stageId, 'Stage ID');
    const stage = await this.prisma.stage.findUnique({
      where: { id: stageId },
      include: { roadmapVersion: { select: { status: true } } },
    });
    if (!stage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage not found.',
      });
    }
    this.assertDraftVersion(stage.roadmapVersion.status);

    await this.prisma.stage.delete({ where: { id: stageId } });
    return { message: 'Stage deleted.' };
  }

  async addPrerequisite(stageId: string, dto: AddStagePrerequisiteDto) {
    assertUuid(stageId, 'Stage ID');
    if (stageId === dto.prerequisiteStageId) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'A stage cannot depend on itself.',
      });
    }

    const [stage, prerequisiteStage] = await Promise.all([
      this.prisma.stage.findUnique({
        where: { id: stageId },
        include: { roadmapVersion: { select: { id: true, status: true } } },
      }),
      this.prisma.stage.findUnique({
        where: { id: dto.prerequisiteStageId },
        select: { id: true, roadmapVersionId: true },
      }),
    ]);

    if (!stage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage not found.',
      });
    }
    this.assertDraftVersion(stage.roadmapVersion.status);

    if (!prerequisiteStage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Prerequisite stage not found.',
      });
    }

    if (prerequisiteStage.roadmapVersionId !== stage.roadmapVersionId) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Prerequisite stage must belong to the same roadmap version.',
      });
    }

    const existingEdges = await this.prisma.stagePrerequisite.findMany({
      where: {
        stage: { roadmapVersionId: stage.roadmapVersionId },
      },
      select: { stageId: true, prerequisiteStageId: true },
    });

    const adjacency = new Map<string, string[]>();
    for (const edge of existingEdges) {
      const list = adjacency.get(edge.stageId) ?? [];
      list.push(edge.prerequisiteStageId);
      adjacency.set(edge.stageId, list);
    }

    // Adding edge (stageId -> prerequisiteStageId) introduces a cycle iff
    // stageId is already reachable from prerequisiteStageId.
    if (hasReachablePath(adjacency, dto.prerequisiteStageId, stageId)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Adding this prerequisite would create a cycle in the roadmap stages.',
      });
    }

    try {
      return await this.prisma.stagePrerequisite.create({
        data: {
          stageId,
          prerequisiteStageId: dto.prerequisiteStageId,
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'This prerequisite relationship already exists.',
        });
      }
      throw error;
    }
  }

  async removePrerequisite(stageId: string, prerequisiteStageId: string) {
    assertUuid(stageId, 'Stage ID');
    assertUuid(prerequisiteStageId, 'Prerequisite stage ID');

    const stage = await this.prisma.stage.findUnique({
      where: { id: stageId },
      include: { roadmapVersion: { select: { status: true } } },
    });
    if (!stage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage not found.',
      });
    }
    this.assertDraftVersion(stage.roadmapVersion.status);

    const deleted = await this.prisma.stagePrerequisite.deleteMany({
      where: { stageId, prerequisiteStageId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Prerequisite relationship not found.',
      });
    }
    return { message: 'Prerequisite removed.' };
  }

  async createActivity(stageId: string, dto: CreateStageActivityDto) {
    assertUuid(stageId, 'Stage ID');
    const stage = await this.prisma.stage.findUnique({
      where: { id: stageId },
      include: { roadmapVersion: { select: { status: true } } },
    });
    if (!stage) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage not found.',
      });
    }
    this.assertDraftVersion(stage.roadmapVersion.status);

    if (!dto.key.startsWith(`${stage.key}.`)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: `Activity key must start with "${stage.key}.".`,
        fields: { key: [`Activity key must start with "${stage.key}.".`] },
      });
    }

    const resourceId = dto.resourceId ?? null;
    const externalUrl = dto.externalUrl ?? null;
    await this.validateActivityTarget(dto.type, resourceId, externalUrl);

    try {
      return await this.prisma.stageActivity.create({
        data: {
          stageId,
          key: dto.key,
          position: dto.position,
          title: dto.title,
          description: dto.description ?? null,
          type: dto.type as PrismaActivityType,
          isRequired: dto.isRequired ?? true,
          estimatedMinutes: dto.estimatedMinutes ?? null,
          resourceId,
          externalUrl,
          instructions: dto.instructions ?? null,
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Activity key or position already exists in this stage.',
        });
      }
      throw error;
    }
  }

  async updateActivity(activityId: string, dto: UpdateStageActivityDto) {
    assertUuid(activityId, 'Activity ID');
    const existing = await this.prisma.stageActivity.findUnique({
      where: { id: activityId },
      include: { stage: { include: { roadmapVersion: { select: { status: true } } } } },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage activity not found.',
      });
    }
    this.assertDraftVersion(existing.stage.roadmapVersion.status);

    const nextType = (dto.type ?? existing.type) as PrismaActivityType;
    const nextResourceId = dto.resourceId !== undefined ? dto.resourceId : existing.resourceId;
    const nextExternalUrl = dto.externalUrl !== undefined ? dto.externalUrl : existing.externalUrl;
    await this.validateActivityTarget(nextType, nextResourceId, nextExternalUrl);

    try {
      return await this.prisma.stageActivity.update({
        where: { id: activityId },
        data: {
          ...(dto.position !== undefined ? { position: dto.position } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.type !== undefined ? { type: dto.type as PrismaActivityType } : {}),
          ...(dto.isRequired !== undefined ? { isRequired: dto.isRequired } : {}),
          ...(dto.estimatedMinutes !== undefined ? { estimatedMinutes: dto.estimatedMinutes } : {}),
          ...(dto.resourceId !== undefined ? { resourceId: dto.resourceId } : {}),
          ...(dto.externalUrl !== undefined ? { externalUrl: dto.externalUrl } : {}),
          ...(dto.instructions !== undefined ? { instructions: dto.instructions } : {}),
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Activity position already exists in this stage.',
        });
      }
      throw error;
    }
  }

  async deleteActivity(activityId: string) {
    assertUuid(activityId, 'Activity ID');
    const existing = await this.prisma.stageActivity.findUnique({
      where: { id: activityId },
      include: { stage: { include: { roadmapVersion: { select: { status: true } } } } },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Stage activity not found.',
      });
    }
    this.assertDraftVersion(existing.stage.roadmapVersion.status);

    await this.prisma.stageActivity.delete({ where: { id: activityId } });
    return { message: 'Activity deleted.' };
  }

  async publishVersion(versionId: string, actor?: AuthenticatedUser) {
    assertUuid(versionId, 'Version ID');
    const version = await this.prisma.roadmapVersion.findUnique({
      where: { id: versionId },
      include: {
        stages: {
          select: {
            id: true,
            prerequisites: { select: { stageId: true, prerequisiteStageId: true } },
          },
        },
      },
    });

    if (!version) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Roadmap version not found.',
      });
    }

    if (version.status !== 'DRAFT') {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: `Cannot publish version with status ${version.status}. Only DRAFT versions can be published.`,
      });
    }

    if (version.stages.length === 0) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Cannot publish a roadmap version with no stages.',
      });
    }

    const stageIds = new Set(version.stages.map((s) => s.id));
    const allEdges = version.stages.flatMap((s) => s.prerequisites);
    for (const edge of allEdges) {
      if (!stageIds.has(edge.prerequisiteStageId)) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'All prerequisite stages must belong to the same roadmap version.',
        });
      }
    }

    if (detectGraphCycle(allEdges)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Cannot publish a roadmap version containing prerequisite cycles.',
      });
    }

    const now = new Date();
    try {
      const published = await this.prisma.$transaction(async (tx) => {
        const previouslyPublished = await tx.roadmapVersion.findMany({
          where: {
            roadmapId: version.roadmapId,
            status: 'PUBLISHED',
            id: { not: versionId },
          },
          select: { id: true, versionNumber: true },
        });

        // Archive the currently published version first so the partial unique index stays satisfied.
        if (previouslyPublished.length > 0) {
          await tx.roadmapVersion.updateMany({
            where: {
              id: { in: previouslyPublished.map((v) => v.id) },
            },
            data: { status: 'ARCHIVED' },
          });
        }

        const updatedVersion = await tx.roadmapVersion.update({
          where: { id: versionId },
          data: {
            status: 'PUBLISHED',
            publishedAt: now,
          },
        });

        await tx.roadmap.update({
          where: { id: version.roadmapId },
          data: { status: 'PUBLISHED' },
        });

        await this.audit.record(
          {
            actor: actor ? { id: actor.id, email: actor.email } : null,
            action: 'ROADMAP_VERSION_PUBLISHED',
            entityType: 'RoadmapVersion',
            entityId: updatedVersion.id,
            metadata: {
              roadmapId: version.roadmapId,
              versionNumber: updatedVersion.versionNumber,
              archivedVersionIds: previouslyPublished.map((v) => v.id),
            },
          },
          tx,
        );

        return updatedVersion;
      });

      return {
        ...published,
        publishedAt: published.publishedAt?.toISOString() ?? null,
      };
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'Another version of this roadmap is already being published. Please retry.',
        });
      }
      throw error;
    }
  }
}
