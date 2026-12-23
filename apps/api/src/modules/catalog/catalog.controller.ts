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
import { CatalogService } from './catalog.service';
import {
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

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // --------------------------------------------------------------------------
  // Technology Fields (1-level subfields)
  // --------------------------------------------------------------------------

  @Get('fields')
  @ApiOperation({ summary: 'List top-level technology fields with 1-level subfields and skills' })
  listFields(@Query() query: CatalogQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.catalogService.listFields(query, user);
  }

  @Post('fields')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a technology field or subfield (editor only)' })
  createField(@Body() dto: CreateFieldDto) {
    return this.catalogService.createField(dto);
  }

  @Patch('fields/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a technology field (editor only)' })
  updateField(@Param('id') id: string, @Body() dto: UpdateFieldDto) {
    return this.catalogService.updateField(id, dto);
  }

  @Delete('fields/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete a technology field (editor only)' })
  deleteField(@Param('id') id: string) {
    return this.catalogService.deleteField(id);
  }

  // --------------------------------------------------------------------------
  // Career Roles
  // --------------------------------------------------------------------------

  @Get('roles')
  @ApiOperation({ summary: 'List career roles linked to fields and skills' })
  listRoles(@Query() query: RolesQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.catalogService.listRoles(query, user);
  }

  @Post('roles')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a career role (editor only)' })
  createRole(@Body() dto: CreateRoleDto) {
    return this.catalogService.createRole(dto);
  }

  @Patch('roles/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a career role (editor only)' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.catalogService.updateRole(id, dto);
  }

  @Delete('roles/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete a career role (editor only)' })
  deleteRole(@Param('id') id: string) {
    return this.catalogService.deleteRole(id);
  }

  // --------------------------------------------------------------------------
  // Skills
  // --------------------------------------------------------------------------

  @Get('skills')
  @ApiOperation({ summary: 'List skills with cursor pagination and filtering' })
  listSkills(@Query() query: SkillsQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.catalogService.listSkills(query, user);
  }

  @Post('skills')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a skill (editor only)' })
  createSkill(@Body() dto: CreateSkillDto) {
    return this.catalogService.createSkill(dto);
  }

  @Patch('skills/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a skill (editor only)' })
  updateSkill(@Param('id') id: string, @Body() dto: UpdateSkillDto) {
    return this.catalogService.updateSkill(id, dto);
  }

  @Delete('skills/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete a skill (editor only)' })
  deleteSkill(@Param('id') id: string) {
    return this.catalogService.deleteSkill(id);
  }

  // --------------------------------------------------------------------------
  // Universities
  // --------------------------------------------------------------------------

  @Get('universities')
  @ApiOperation({ summary: 'List universities with cursor pagination and filtering' })
  listUniversities(@Query() query: UniversitiesQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.catalogService.listUniversities(query, user);
  }

  @Post('universities')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Create a university (editor only)' })
  createUniversity(@Body() dto: CreateUniversityDto) {
    return this.catalogService.createUniversity(dto);
  }

  @Patch('universities/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Update a university (editor only)' })
  updateUniversity(@Param('id') id: string, @Body() dto: UpdateUniversityDto) {
    return this.catalogService.updateUniversity(id, dto);
  }

  @Delete('universities/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(PersistedRole.CONTENT_ADMIN, PersistedRole.SYSTEM_ADMIN)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Delete a university (editor only)' })
  deleteUniversity(@Param('id') id: string) {
    return this.catalogService.deleteUniversity(id);
  }
}
