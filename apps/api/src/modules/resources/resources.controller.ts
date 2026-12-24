import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PersistedRole } from '@pathly/shared';
import { AuthGuard } from '../../common/auth/auth.guard';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Roles } from '../../common/auth/roles.decorator';
import { RolesGuard } from '../../common/auth/roles.guard';
import { PaginationQueryDto } from '../../common/pagination';
import {
  AdminReportsQueryDto,
  CreateBookmarkDto,
  CreateResourceDto,
  CreateResourceReportDto,
  ResourcesQueryDto,
  UpdateReportDto,
  UpdateResourceDto,
} from './dto/resources.dto';
import { ResourcesService } from './resources.service';

@ApiTags('resources')
@Controller('resources')
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get()
  @ApiOperation({ summary: 'List learning resources with cursor pagination and filters' })
  listResources(@Query() query: ResourcesQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.resourcesService.listResources(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get learning resource details' })
  getResource(@Param('id') id: string, @CurrentUser() user?: AuthenticatedUser) {
    return this.resourcesService.getResourceById(id, user);
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a learning resource (editor only)' })
  createResource(@Body() dto: CreateResourceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.resourcesService.createResource(dto, user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a learning resource (editor only)' })
  updateResource(
    @Param('id') id: string,
    @Body() dto: UpdateResourceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resourcesService.updateResource(id, dto, user);
  }

  @Post(':id/reports')
  @UseGuards(AuthGuard)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Submit an open report for a resource (max one open per user/resource)' })
  createReport(
    @Param('id') id: string,
    @Body() dto: CreateResourceReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resourcesService.createReport(user.id, id, dto);
  }
}

@ApiTags('bookmarks')
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller('bookmarks')
export class BookmarksController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get()
  @ApiOperation({ summary: 'List current user bookmarks' })
  listBookmarks(@Query() query: PaginationQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.resourcesService.listBookmarks(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Bookmark a learning resource' })
  createBookmark(@Body() dto: CreateBookmarkDto, @CurrentUser() user: AuthenticatedUser) {
    return this.resourcesService.createBookmark(user.id, dto);
  }

  @Delete(':resourceId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a bookmarked learning resource' })
  deleteBookmark(
    @Param('resourceId') resourceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resourcesService.deleteBookmark(user.id, resourceId);
  }
}

@ApiTags('admin-reports')
@ApiCookieAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(PersistedRole.MODERATOR, PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
@Controller('admin/reports')
export class AdminReportsController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get()
  @ApiOperation({ summary: 'List resource reports for moderation' })
  listReports(@Query() query: AdminReportsQueryDto) {
    return this.resourcesService.listAdminReports(query);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mark a report in review, resolved, or dismissed with audit logging' })
  updateReport(
    @Param('id') id: string,
    @Body() dto: UpdateReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resourcesService.updateAdminReport(id, dto, user);
  }
}
