import { Injectable } from '@nestjs/common';
import type { Prisma } from '@pathly/database';
import type { PaginatedResponse } from '@pathly/shared';
import { PrismaService } from '../../common/database/prisma.service';
import { buildPaginatedResponse, resolveLimit } from '../../common/pagination';
import type { AuditLogsQueryDto } from './dto/admin-audit.dto';

export interface AuditLogActor {
  id: string;
  email: string;
}

export interface AuditLogEntry {
  actor?: AuditLogActor | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Appends an immutable audit entry. Pass `tx` when called inside a Prisma transaction
   * so the audit record commits atomically with the underlying mutation.
   */
  async record(entry: AuditLogEntry, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        actorId: entry.actor?.id ?? null,
        actorEmail: entry.actor?.email ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        metadata: entry.metadata,
      },
    });
  }

  async list(query: AuditLogsQueryDto): Promise<PaginatedResponse<AuditLogRecord>> {
    const limit = resolveLimit(query.limit);
    const createdAtFilter: Prisma.DateTimeFilter = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };

    const where: Prisma.AuditLogWhereInput = {
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.from || query.to ? { createdAt: createdAtFilter } : {}),
    };

    const rows = await this.prisma.auditLog.findMany({
      where,
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        actorId: true,
        actorEmail: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        createdAt: true,
      },
    });

    const mapped: AuditLogRecord[] = rows.map((row) => ({
      id: row.id,
      actorId: row.actorId,
      actorEmail: row.actorEmail,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      metadata: row.metadata,
      createdAt: row.createdAt.toISOString(),
    }));

    return buildPaginatedResponse(mapped, limit);
  }
}
