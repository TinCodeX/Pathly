import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CatalogStatus as PrismaCatalogStatus,
  DifficultyLevel as PrismaDifficultyLevel,
  Prisma,
  ReportStatus,
  ResourceCost as PrismaResourceCost,
  ResourceReportReason as PrismaReportReason,
  ResourceType as PrismaResourceType,
  VerificationStatus as PrismaVerificationStatus,
} from '@pathly/database';
import { ERROR_CODES } from '@pathly/shared';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditService } from '../admin-audit/audit.service';
import {
  assertUuid,
  buildPaginatedResponse,
  isContentEditor,
  isPrismaError,
  resolveLimit,
  type PaginationQueryDto,
} from '../../common/pagination';
import type {
  AdminReportsQueryDto,
  CreateBookmarkDto,
  CreateResourceDto,
  CreateResourceReportDto,
  ResourcesQueryDto,
  UpdateReportDto,
  UpdateResourceDto,
} from './dto/resources.dto';

function normalizeUrl(raw: string): string {
  const url = new URL(raw.trim());
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1);
  }
  return url.toString();
}

@Injectable()
export class ResourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listResources(query: ResourcesQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);
    const effectiveStatus = editor && query.status ? query.status : 'PUBLISHED';

    const where: Prisma.LearningResourceWhereInput = {
      status: effectiveStatus as PrismaCatalogStatus,
      ...(query.type ? { type: query.type as PrismaResourceType } : {}),
      ...(query.difficulty ? { difficulty: query.difficulty as PrismaDifficultyLevel } : {}),
      ...(query.costType ? { costType: query.costType as PrismaResourceCost } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus as PrismaVerificationStatus }
        : {}),
      ...(query.fieldSlug
        ? { fields: { some: { field: { slug: query.fieldSlug } } } }
        : {}),
      ...(query.skillSlug
        ? { skills: { some: { skill: { slug: query.skillSlug } } } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { provider: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.learningResource.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        url: true,
        description: true,
        provider: true,
        type: true,
        difficulty: true,
        costType: true,
        estimatedMinutes: true,
        language: true,
        verificationStatus: true,
        verifiedAt: true,
        status: true,
        fields: {
          select: { field: { select: { id: true, slug: true, name: true } } },
        },
        skills: {
          select: { skill: { select: { id: true, slug: true, name: true } } },
        },
        ...(user
          ? {
              bookmarks: {
                where: { userId: user.id },
                select: { id: true },
                take: 1,
              },
            }
          : {}),
      },
    });

    const mapped = rows.map((row) => ({
      id: row.id,
      title: row.title,
      url: row.url,
      description: row.description,
      provider: row.provider,
      type: row.type,
      difficulty: row.difficulty,
      costType: row.costType,
      estimatedMinutes: row.estimatedMinutes,
      language: row.language,
      verificationStatus: row.verificationStatus,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      status: row.status,
      fields: row.fields.map((f) => f.field),
      skills: row.skills.map((s) => s.skill),
      isBookmarked: 'bookmarks' in row && Array.isArray(row.bookmarks) && row.bookmarks.length > 0,
    }));

    return buildPaginatedResponse(mapped, limit);
  }

  async getResourceById(id: string, user?: AuthenticatedUser) {
    assertUuid(id, 'Resource ID');
    const editor = isContentEditor(user);

    const row = await this.prisma.learningResource.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        url: true,
        description: true,
        provider: true,
        type: true,
        difficulty: true,
        costType: true,
        estimatedMinutes: true,
        language: true,
        verificationStatus: true,
        verifiedAt: true,
        lastCheckedAt: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        fields: {
          select: { field: { select: { id: true, slug: true, name: true } } },
        },
        skills: {
          select: { skill: { select: { id: true, slug: true, name: true } } },
        },
        ...(user
          ? {
              bookmarks: {
                where: { userId: user.id },
                select: { id: true },
                take: 1,
              },
            }
          : {}),
      },
    });

    if (!row || (!editor && row.status !== 'PUBLISHED')) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Learning resource not found.',
      });
    }

    return {
      id: row.id,
      title: row.title,
      url: row.url,
      description: row.description,
      provider: row.provider,
      type: row.type,
      difficulty: row.difficulty,
      costType: row.costType,
      estimatedMinutes: row.estimatedMinutes,
      language: row.language,
      verificationStatus: row.verificationStatus,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      fields: row.fields.map((f) => f.field),
      skills: row.skills.map((s) => s.skill),
      isBookmarked: 'bookmarks' in row && Array.isArray(row.bookmarks) && row.bookmarks.length > 0,
    };
  }

  async createResource(dto: CreateResourceDto, actor: AuthenticatedUser) {
    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeUrl(dto.url);
    } catch {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid URL format.',
        fields: { url: ['Please provide a valid HTTP(S) URL.'] },
      });
    }

    const verificationStatus = (dto.verificationStatus ?? 'PENDING') as PrismaVerificationStatus;
    try {
      return await this.prisma.learningResource.create({
        data: {
          title: dto.title,
          url: dto.url,
          normalizedUrl,
          description: dto.description ?? null,
          provider: dto.provider ?? null,
          type: dto.type as PrismaResourceType,
          difficulty: (dto.difficulty ?? 'BEGINNER') as PrismaDifficultyLevel,
          costType: (dto.costType ?? 'FREE') as PrismaResourceCost,
          estimatedMinutes: dto.estimatedMinutes ?? null,
          language: dto.language ?? 'en',
          verificationStatus,
          ...(verificationStatus === 'VERIFIED'
            ? { verifiedAt: new Date(), verifiedById: actor.id }
            : {}),
          status: (dto.status ?? 'PUBLISHED') as PrismaCatalogStatus,
          createdById: actor.id,
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'A learning resource with this URL already exists.',
          fields: { url: ['A learning resource with this URL already exists.'] },
        });
      }
      throw error;
    }
  }

  async updateResource(id: string, dto: UpdateResourceDto, actor: AuthenticatedUser) {
    assertUuid(id, 'Resource ID');
    let normalizedUrl: string | undefined;
    if (dto.url !== undefined) {
      try {
        normalizedUrl = normalizeUrl(dto.url);
      } catch {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Invalid URL format.',
          fields: { url: ['Please provide a valid HTTP(S) URL.'] },
        });
      }
    }

    try {
      return await this.prisma.learningResource.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.url !== undefined ? { url: dto.url, normalizedUrl } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.provider !== undefined ? { provider: dto.provider } : {}),
          ...(dto.type !== undefined ? { type: dto.type as PrismaResourceType } : {}),
          ...(dto.difficulty !== undefined
            ? { difficulty: dto.difficulty as PrismaDifficultyLevel }
            : {}),
          ...(dto.costType !== undefined ? { costType: dto.costType as PrismaResourceCost } : {}),
          ...(dto.estimatedMinutes !== undefined
            ? { estimatedMinutes: dto.estimatedMinutes }
            : {}),
          ...(dto.verificationStatus !== undefined
            ? {
                verificationStatus: dto.verificationStatus as PrismaVerificationStatus,
                ...(dto.verificationStatus === 'VERIFIED'
                  ? { verifiedAt: new Date(), verifiedById: actor.id }
                  : {}),
              }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status as PrismaCatalogStatus } : {}),
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'A learning resource with this URL already exists.',
        });
      }
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException({
          code: ERROR_CODES.NOT_FOUND,
          message: 'Learning resource not found.',
        });
      }
      throw error;
    }
  }

  async listBookmarks(userId: string, query: PaginationQueryDto) {
    const limit = resolveLimit(query.limit);
    const rows = await this.prisma.bookmark.findMany({
      where: { userId },
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        resourceId: true,
        note: true,
        createdAt: true,
        resource: {
          select: {
            id: true,
            title: true,
            url: true,
            provider: true,
            type: true,
            difficulty: true,
            costType: true,
            verificationStatus: true,
            status: true,
          },
        },
      },
    });

    const mapped = rows.map((row) => ({
      id: row.id,
      resourceId: row.resourceId,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
      resource: row.resource,
    }));

    return buildPaginatedResponse(mapped, limit);
  }

  async createBookmark(userId: string, dto: CreateBookmarkDto) {
    const resource = await this.prisma.learningResource.findUnique({
      where: { id: dto.resourceId },
      select: { id: true, status: true },
    });
    if (!resource || resource.status !== 'PUBLISHED') {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Learning resource not found.',
      });
    }

    const bookmark = await this.prisma.bookmark.upsert({
      where: { userId_resourceId: { userId, resourceId: dto.resourceId } },
      update: { ...(dto.note !== undefined ? { note: dto.note } : {}) },
      create: {
        userId,
        resourceId: dto.resourceId,
        note: dto.note ?? null,
      },
      select: {
        id: true,
        resourceId: true,
        note: true,
        createdAt: true,
      },
    });

    return {
      ...bookmark,
      createdAt: bookmark.createdAt.toISOString(),
    };
  }

  async deleteBookmark(userId: string, resourceId: string) {
    assertUuid(resourceId, 'Resource ID');
    const deleted = await this.prisma.bookmark.deleteMany({
      where: { userId, resourceId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Bookmark not found.',
      });
    }
    return { message: 'Bookmark removed.' };
  }

  async createReport(userId: string, resourceId: string, dto: CreateResourceReportDto) {
    assertUuid(resourceId, 'Resource ID');
    const resource = await this.prisma.learningResource.findUnique({
      where: { id: resourceId },
      select: { id: true },
    });
    if (!resource) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Learning resource not found.',
      });
    }

    const existingOpen = await this.prisma.resourceReport.findFirst({
      where: { userId, resourceId, status: ReportStatus.OPEN },
      select: { id: true },
    });
    if (existingOpen) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: 'You already have an open report for this resource.',
      });
    }

    try {
      const report = await this.prisma.resourceReport.create({
        data: {
          userId,
          resourceId,
          reason: dto.reason as PrismaReportReason,
          details: dto.details ?? null,
          status: ReportStatus.OPEN,
        },
        select: {
          id: true,
          resourceId: true,
          reason: true,
          details: true,
          status: true,
          createdAt: true,
        },
      });
      return {
        ...report,
        createdAt: report.createdAt.toISOString(),
      };
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: 'You already have an open report for this resource.',
        });
      }
      throw error;
    }
  }

  async listAdminReports(query: AdminReportsQueryDto) {
    const limit = resolveLimit(query.limit);
    const statusFilter = query.status === 'ALL' ? undefined : (query.status ?? ReportStatus.OPEN);

    const where: Prisma.ResourceReportWhereInput = {
      ...(statusFilter ? { status: statusFilter as ReportStatus } : {}),
      ...(query.reason ? { reason: query.reason as PrismaReportReason } : {}),
    };

    const rows = await this.prisma.resourceReport.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        reason: true,
        details: true,
        status: true,
        resolutionNote: true,
        reviewedAt: true,
        createdAt: true,
        user: { select: { id: true, fullName: true, email: true } },
        resource: {
          select: { id: true, title: true, url: true, verificationStatus: true, status: true },
        },
        reviewedBy: { select: { id: true, fullName: true, email: true } },
      },
    });

    const mapped = rows.map((row) => ({
      ...row,
      reviewedAt: row.reviewedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));

    return buildPaginatedResponse(mapped, limit);
  }

  async updateAdminReport(id: string, dto: UpdateReportDto, actor: AuthenticatedUser) {
    assertUuid(id, 'Report ID');
    const existing = await this.prisma.resourceReport.findUnique({
      where: { id },
      select: { id: true, resourceId: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Resource report not found.',
      });
    }

    if (existing.status === ReportStatus.RESOLVED || existing.status === ReportStatus.DISMISSED) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: `Report is already ${existing.status}.`,
      });
    }

    const now = new Date();
    const action =
      dto.status === 'RESOLVED'
        ? 'REPORT_RESOLVED'
        : dto.status === 'DISMISSED'
          ? 'REPORT_DISMISSED'
          : 'REPORT_IN_REVIEW';

    const updated = await this.prisma.$transaction(async (tx) => {
      const report = await tx.resourceReport.update({
        where: { id },
        data: {
          status: dto.status as ReportStatus,
          resolutionNote: dto.resolutionNote ?? null,
          reviewedById: actor.id,
          reviewedAt: now,
        },
        select: {
          id: true,
          resourceId: true,
          reason: true,
          details: true,
          status: true,
          resolutionNote: true,
          reviewedAt: true,
          createdAt: true,
        },
      });

      await this.audit.record(
        {
          actor: { id: actor.id, email: actor.email },
          action,
          entityType: 'ResourceReport',
          entityId: report.id,
          metadata: {
            resourceId: report.resourceId,
            previousStatus: existing.status,
            nextStatus: report.status,
            resolutionNote: report.resolutionNote,
          },
        },
        tx,
      );

      return report;
    });

    return {
      ...updated,
      reviewedAt: updated.reviewedAt?.toISOString() ?? null,
      createdAt: updated.createdAt.toISOString(),
    };
  }
}
