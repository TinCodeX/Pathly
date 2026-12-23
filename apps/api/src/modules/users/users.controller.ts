import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Res, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthGuard } from '../../common/auth/auth.guard';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { buildSessionCookieOptions } from '../../common/auth/tokens';
import { getApiEnv } from '../../config/env';
import { UpdateMeDto } from '../profiles/dto/profile.dto';
import { ProfilesService } from '../profiles/profiles.service';

@ApiTags('users')
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller('users')
export class UsersController {
  private readonly env = getApiEnv();

  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the current user account and student profile' })
  @ApiOkResponse({ description: 'Current user account and profile.' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profilesService.getUserWithProfile(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update allowed account and student profile fields' })
  @ApiOkResponse({ description: 'Updated account and profile.' })
  updateMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateMeDto) {
    return this.profilesService.updateUserAndProfile(user.id, dto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request account deletion and revoke all active sessions' })
  @ApiOkResponse({ description: 'Account marked PENDING_DELETION and sessions revoked.' })
  async deleteMe(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.profilesService.requestAccountDeletion(user.id);
    res.clearCookie(this.env.sessionCookieName, buildSessionCookieOptions(this.env));
    return {
      message: 'Account deletion requested. All active sessions have been revoked.',
      deletionRequestedAt: result.deletionRequestedAt,
    };
  }
}
