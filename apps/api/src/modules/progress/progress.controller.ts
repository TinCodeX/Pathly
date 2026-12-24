import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/auth/auth.guard';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import {
  CreateEnrollmentDto,
  EnrollmentsQueryDto,
  ToggleActivityCompletionDto,
} from './dto/progress.dto';
import { ProgressService } from './progress.service';

@ApiTags('enrollments')
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller('enrollments')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Post()
  @ApiOperation({ summary: 'Enroll the current user in a published roadmap version' })
  createEnrollment(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEnrollmentDto) {
    return this.progressService.createEnrollment(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List current user enrollments with computed progress' })
  listEnrollments(@CurrentUser() user: AuthenticatedUser, @Query() query: EnrollmentsQueryDto) {
    return this.progressService.listEnrollments(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get enrollment detail, stages, and progress for the current user' })
  getEnrollment(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.progressService.getEnrollmentById(user.id, id);
  }

  @Post(':id/completions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle/upsert activity completion and recompute progress' })
  toggleCompletion(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ToggleActivityCompletionDto,
  ) {
    return this.progressService.toggleActivityCompletion(user.id, id, dto);
  }
}
