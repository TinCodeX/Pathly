import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CatalogStatus as PrismaCatalogStatus,
  DemandLevel as PrismaDemandLevel,
  Prisma,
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
} from '../../common/pagination';
import type {
  CatalogQueryDto,
  CreateFieldDto,
  CreateRoleDto,
  CreateSkillDto,
  CreateUniversityDto,
  RolesQueryDto,
  SkillsQueryDto,
  UniversitiesQueryDto,
  UpdateFieldDto,
  UpdateRoleDto,
  UpdateSkillDto,
  UpdateUniversityDto,
} from './dto/catalog.dto';

function handleCatalogWriteError(error: unknown, entityLabel: string): never {
  if (isPrismaError(error, 'P2002')) {
    throw new ConflictException({
      code: ERROR_CODES.CONFLICT,
      message: `${entityLabel} with the same unique identifier already exists.`,
    });
  }
  if (isPrismaError(error, 'P2025')) {
    throw new NotFoundException({
      code: ERROR_CODES.NOT_FOUND,
      message: `${entityLabel} not found.`,
    });
  }
  if (isPrismaError(error, 'P2003')) {
    throw new BadRequestException({
      code: ERROR_CODES.BAD_REQUEST,
      message: `Cannot modify ${entityLabel.toLowerCase()} because of related records.`,
    });
  }
  const message = error instanceof Error ? error.message : '';
  if (message.includes('one level of subfields') || message.includes('cannot become a subfield')) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Technology fields support at most one level of subfields.',
    });
  }
  throw error;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listFields(query: CatalogQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);
    const effectiveStatus = editor && query.status ? query.status : 'PUBLISHED';

    const where: Prisma.TechnologyFieldWhereInput = {
      parentId: null,
      status: effectiveStatus as PrismaCatalogStatus,
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.technologyField.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        status: true,
        sortOrder: true,
        subfields: {
          where: editor && query.status ? { status: query.status as PrismaCatalogStatus } : { status: 'PUBLISHED' },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            slug: true,
            name: true,
            description: true,
            status: true,
            sortOrder: true,
            parentId: true,
          },
        },
        fieldSkills: {
          select: {
            importance: true,
            skill: { select: { id: true, slug: true, name: true, category: true } },
          },
          orderBy: { skill: { name: 'asc' } },
        },
      },
    });

    const mapped = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      status: row.status,
      sortOrder: row.sortOrder,
      subfields: row.subfields,
      skills: row.fieldSkills.map((fs) => ({ ...fs.skill, importance: fs.importance })),
    }));

    return buildPaginatedResponse(mapped, limit);
  }

  async createField(dto: CreateFieldDto, actor?: AuthenticatedUser) {
    try {
      const created = await this.prisma.technologyField.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          description: dto.description ?? null,
          parentId: dto.parentId ?? null,
          status: (dto.status ?? 'DRAFT') as PrismaCatalogStatus,
          sortOrder: dto.sortOrder ?? 0,
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_FIELD_CREATED',
        entityType: 'TechnologyField',
        entityId: created.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    } catch (error) {
      handleCatalogWriteError(error, 'Technology field');
    }
  }

  async updateField(id: string, dto: UpdateFieldDto, actor?: AuthenticatedUser) {
    assertUuid(id, 'Field ID');
    try {
      const updated = await this.prisma.technologyField.update({
        where: { id },
        data: {
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
          ...(dto.status !== undefined ? { status: dto.status as PrismaCatalogStatus } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_FIELD_UPDATED',
        entityType: 'TechnologyField',
        entityId: updated.id,
        metadata: { slug: updated.slug, status: updated.status },
      });
      return updated;
    } catch (error) {
      handleCatalogWriteError(error, 'Technology field');
    }
  }

  async deleteField(id: string, actor?: AuthenticatedUser) {
    assertUuid(id, 'Field ID');
    try {
      const deleted = await this.prisma.technologyField.delete({ where: { id } });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_FIELD_DELETED',
        entityType: 'TechnologyField',
        entityId: deleted.id,
        metadata: { slug: deleted.slug },
      });
      return { message: 'Technology field deleted.' };
    } catch (error) {
      handleCatalogWriteError(error, 'Technology field');
    }
  }

  async listRoles(query: RolesQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);
    const effectiveStatus = editor && query.status ? query.status : 'PUBLISHED';

    const where: Prisma.CareerRoleWhereInput = {
      status: effectiveStatus as PrismaCatalogStatus,
      ...(query.demandLevel ? { demandLevel: query.demandLevel as PrismaDemandLevel } : {}),
      ...(query.fieldSlug
        ? { fields: { some: { field: { slug: query.fieldSlug } } } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.careerRole.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        demandLevel: true,
        status: true,
        sortOrder: true,
        fields: {
          select: {
            isPrimary: true,
            field: { select: { id: true, slug: true, name: true, parentId: true } },
          },
        },
        skills: {
          select: {
            importance: true,
            skill: { select: { id: true, slug: true, name: true, category: true } },
          },
          orderBy: { skill: { name: 'asc' } },
        },
      },
    });

    const mapped = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      demandLevel: row.demandLevel,
      status: row.status,
      sortOrder: row.sortOrder,
      fields: row.fields.map((f) => ({ ...f.field, isPrimary: f.isPrimary })),
      skills: row.skills.map((s) => ({ ...s.skill, importance: s.importance })),
    }));

    return buildPaginatedResponse(mapped, limit);
  }

  async createRole(dto: CreateRoleDto, actor?: AuthenticatedUser) {
    try {
      const created = await this.prisma.careerRole.create({
        data: {
          slug: dto.slug,
          title: dto.title,
          description: dto.description ?? null,
          demandLevel: (dto.demandLevel ?? null) as PrismaDemandLevel | null,
          status: (dto.status ?? 'DRAFT') as PrismaCatalogStatus,
          sortOrder: dto.sortOrder ?? 0,
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_ROLE_CREATED',
        entityType: 'CareerRole',
        entityId: created.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    } catch (error) {
      handleCatalogWriteError(error, 'Career role');
    }
  }

  async updateRole(id: string, dto: UpdateRoleDto, actor?: AuthenticatedUser) {
    assertUuid(id, 'Role ID');
    try {
      const updated = await this.prisma.careerRole.update({
        where: { id },
        data: {
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.demandLevel !== undefined
            ? { demandLevel: dto.demandLevel as PrismaDemandLevel | null }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status as PrismaCatalogStatus } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_ROLE_UPDATED',
        entityType: 'CareerRole',
        entityId: updated.id,
        metadata: { slug: updated.slug, status: updated.status },
      });
      return updated;
    } catch (error) {
      handleCatalogWriteError(error, 'Career role');
    }
  }

  async deleteRole(id: string, actor?: AuthenticatedUser) {
    assertUuid(id, 'Role ID');
    try {
      const deleted = await this.prisma.careerRole.delete({ where: { id } });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_ROLE_DELETED',
        entityType: 'CareerRole',
        entityId: deleted.id,
        metadata: { slug: deleted.slug },
      });
      return { message: 'Career role deleted.' };
    } catch (error) {
      handleCatalogWriteError(error, 'Career role');
    }
  }

  async listSkills(query: SkillsQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);
    const effectiveStatus = editor && query.status ? query.status : 'PUBLISHED';

    const where: Prisma.SkillWhereInput = {
      status: effectiveStatus as PrismaCatalogStatus,
      ...(query.category ? { category: { equals: query.category, mode: 'insensitive' } } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.skill.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        category: true,
        description: true,
        status: true,
      },
    });

    return buildPaginatedResponse(rows, limit);
  }

  async createSkill(dto: CreateSkillDto, actor?: AuthenticatedUser) {
    try {
      const created = await this.prisma.skill.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          category: dto.category ?? null,
          description: dto.description ?? null,
          status: (dto.status ?? 'PUBLISHED') as PrismaCatalogStatus,
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_SKILL_CREATED',
        entityType: 'Skill',
        entityId: created.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    } catch (error) {
      handleCatalogWriteError(error, 'Skill');
    }
  }

  async updateSkill(id: string, dto: UpdateSkillDto, actor?: AuthenticatedUser) {
    assertUuid(id, 'Skill ID');
    try {
      const updated = await this.prisma.skill.update({
        where: { id },
        data: {
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.category !== undefined ? { category: dto.category } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.status !== undefined ? { status: dto.status as PrismaCatalogStatus } : {}),
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_SKILL_UPDATED',
        entityType: 'Skill',
        entityId: updated.id,
        metadata: { slug: updated.slug, status: updated.status },
      });
      return updated;
    } catch (error) {
      handleCatalogWriteError(error, 'Skill');
    }
  }

  async deleteSkill(id: string, actor?: AuthenticatedUser) {
    assertUuid(id, 'Skill ID');
    try {
      const deleted = await this.prisma.skill.delete({ where: { id } });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_SKILL_DELETED',
        entityType: 'Skill',
        entityId: deleted.id,
        metadata: { slug: deleted.slug },
      });
      return { message: 'Skill deleted.' };
    } catch (error) {
      handleCatalogWriteError(error, 'Skill');
    }
  }

  async listUniversities(query: UniversitiesQueryDto, user?: AuthenticatedUser) {
    const limit = resolveLimit(query.limit);
    const editor = isContentEditor(user);
    const showAll = editor && query.includeInactive === true;

    const where: Prisma.UniversityWhereInput = {
      ...(showAll ? {} : { isActive: true }),
      ...(query.country ? { country: { equals: query.country, mode: 'insensitive' } } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { city: { contains: query.q, mode: 'insensitive' } },
              { country: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.university.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        country: true,
        city: true,
        websiteUrl: true,
        isActive: true,
      },
    });

    return buildPaginatedResponse(rows, limit);
  }

  async createUniversity(dto: CreateUniversityDto, actor?: AuthenticatedUser) {
    try {
      const created = await this.prisma.university.create({
        data: {
          name: dto.name,
          country: dto.country,
          city: dto.city ?? null,
          websiteUrl: dto.websiteUrl ?? null,
          isActive: dto.isActive ?? true,
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_UNIVERSITY_CREATED',
        entityType: 'University',
        entityId: created.id,
        metadata: { name: created.name, country: created.country },
      });
      return created;
    } catch (error) {
      handleCatalogWriteError(error, 'University');
    }
  }

  async updateUniversity(id: string, dto: UpdateUniversityDto, actor?: AuthenticatedUser) {
    assertUuid(id, 'University ID');
    try {
      const updated = await this.prisma.university.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.country !== undefined ? { country: dto.country } : {}),
          ...(dto.city !== undefined ? { city: dto.city } : {}),
          ...(dto.websiteUrl !== undefined ? { websiteUrl: dto.websiteUrl } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
      });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_UNIVERSITY_UPDATED',
        entityType: 'University',
        entityId: updated.id,
        metadata: { name: updated.name, isActive: updated.isActive },
      });
      return updated;
    } catch (error) {
      handleCatalogWriteError(error, 'University');
    }
  }

  async deleteUniversity(id: string, actor?: AuthenticatedUser) {
    assertUuid(id, 'University ID');
    try {
      const deleted = await this.prisma.university.delete({ where: { id } });
      await this.audit.record({
        actor: actor ? { id: actor.id, email: actor.email } : null,
        action: 'CATALOG_UNIVERSITY_DELETED',
        entityType: 'University',
        entityId: deleted.id,
        metadata: { name: deleted.name, country: deleted.country },
      });
      return { message: 'University deleted.' };
    } catch (error) {
      handleCatalogWriteError(error, 'University');
    }
  }
}
