import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PersistedRole } from '@pathly/shared';
import { AuthGuard } from '../../common/auth/auth.guard';
import { Roles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { AuditService } from './audit.service';
import { AuditLogsQueryDto } from './dto/admin-audit.dto';

@ApiTags('admin-audit')
@ApiCookieAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(PersistedRole.SYSTEM_ADMIN)
@Controller('admin/audit-logs')
export class AdminAuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'List append-only audit logs (SYSTEM_ADMIN only)' })
  listAuditLogs(@Query() query: AuditLogsQueryDto) {
    return this.auditService.list(query);
  }
}
