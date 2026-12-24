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
import {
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
import { RoadmapsService } from './roadmaps.service';

@ApiTags('roadmaps')
@Controller('roadmaps')
export class RoadmapsController {
  constructor(private readonly roadmapsService: RoadmapsService) {}

  @Get()
  @ApiOperation({ summary: 'List roadmaps (published for public; drafts visible to editors)' })
  listRoadmaps(@Query() query: RoadmapsQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.roadmapsService.listRoadmaps(query, user);
  }

  // --------------------------------------------------------------------------
  // Authoring & Publishing (CONTENT_ADMIN, SYSTEM_ADMIN)
  // --------------------------------------------------------------------------

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a draft roadmap (and optional initial v1 draft version)' })
  createRoadmap(@Body() dto: CreateRoadmapDto, @CurrentUser() user: AuthenticatedUser) {
    return this.roadmapsService.createRoadmap(dto, user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update roadmap metadata (editor only)' })
  updateRoadmap(
    @Param('id') id: string,
    @Body() dto: UpdateRoadmapDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roadmapsService.updateRoadmap(id, dto, user);
  }

  @Post(':id/versions')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a new draft version for a roadmap (editor only)' })
  createVersion(
    @Param('id') roadmapId: string,
    @Body() dto: CreateRoadmapVersionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roadmapsService.createVersion(roadmapId, dto, user);
  }

  @Patch('versions/:versionId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a draft roadmap version (editor only)' })
  updateVersion(@Param('versionId') versionId: string, @Body() dto: UpdateRoadmapVersionDto) {
    return this.roadmapsService.updateVersion(versionId, dto);
  }

  @Post('versions/:versionId/publish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Publish a draft roadmap version (archives previous published version)' })
  publishVersion(
    @Param('versionId') versionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roadmapsService.publishVersion(versionId, user);
  }

  @Post('versions/:versionId/stages')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a stage in a draft roadmap version (editor only)' })
  createStage(@Param('versionId') versionId: string, @Body() dto: CreateStageDto) {
    return this.roadmapsService.createStage(versionId, dto);
  }

  @Patch('stages/:stageId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a stage in a draft roadmap version (editor only)' })
  updateStage(@Param('stageId') stageId: string, @Body() dto: UpdateStageDto) {
    return this.roadmapsService.updateStage(stageId, dto);
  }

  @Delete('stages/:stageId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete a stage in a draft roadmap version (editor only)' })
  deleteStage(@Param('stageId') stageId: string) {
    return this.roadmapsService.deleteStage(stageId);
  }

  @Post('stages/:stageId/prerequisites')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Add a prerequisite edge between two stages (DAG cycle-checked)' })
  addPrerequisite(@Param('stageId') stageId: string, @Body() dto: AddStagePrerequisiteDto) {
    return this.roadmapsService.addPrerequisite(stageId, dto);
  }

  @Delete('stages/:stageId/prerequisites/:prerequisiteStageId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Remove a prerequisite edge from a draft stage' })
  removePrerequisite(
    @Param('stageId') stageId: string,
    @Param('prerequisiteStageId') prerequisiteStageId: string,
  ) {
    return this.roadmapsService.removePrerequisite(stageId, prerequisiteStageId);
  }

  @Post('stages/:stageId/activities')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create an activity in a draft stage (type/target validated)' })
  createActivity(@Param('stageId') stageId: string, @Body() dto: CreateStageActivityDto) {
    return this.roadmapsService.createActivity(stageId, dto);
  }

  @Patch('activities/:activityId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update an activity in a draft stage (type/target validated)' })
  updateActivity(@Param('activityId') activityId: string, @Body() dto: UpdateStageActivityDto) {
    return this.roadmapsService.updateActivity(activityId, dto);
  }

  @Delete('activities/:activityId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete an activity in a draft stage' })
  deleteActivity(@Param('activityId') activityId: string) {
    return this.roadmapsService.deleteActivity(activityId);
  }

  // Keep dynamic GET :slug last so static segments stay unambiguous.
  @Get(':slug')
  @ApiOperation({ summary: 'Get roadmap detail and stages by slug' })
  getRoadmap(
    @Param('slug') slug: string,
    @Query() query: RoadmapDetailQueryDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.roadmapsService.getRoadmapBySlug(slug, query, user);
  }
}
