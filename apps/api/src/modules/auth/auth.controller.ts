import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthGuard } from '../../common/auth/auth.guard';
import type { AuthenticatedUser, RequestWithAuth } from '../../common/auth/authenticated-request';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { buildSessionCookieOptions } from '../../common/auth/tokens';
import { getApiEnv } from '../../config/env';
import { AuthService, type RequestMeta } from './auth.service';
import {
  AuthSessionResponseDto,
  LoginDto,
  MessageResponseDto,
  PasswordResetConfirmDto,
  PasswordResetRequestDto,
  RegisterDto,
  VerifyEmailDto,
} from './dto/auth.dto';

function getRequestMeta(req: RequestWithAuth): RequestMeta {
  const userAgent = req.header('user-agent');
  return {
    ipAddress: req.ip ?? req.socket.remoteAddress ?? null,
    userAgent: userAgent ? userAgent.slice(0, 512) : null,
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly env = getApiEnv();

  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new student account and start a session' })
  @ApiCreatedResponse({ type: AuthSessionResponseDto })
  @ApiConflictResponse({ description: 'Email address is already registered.' })
  @ApiBadRequestResponse({ description: 'Validation error.' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResponseDto> {
    const result = await this.authService.register(dto, getRequestMeta(req));
    res.cookie(
      this.env.sessionCookieName,
      result.rawSessionToken,
      buildSessionCookieOptions(this.env, result.expiresAt),
    );
    return { user: result.user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials.' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionResponseDto> {
    const result = await this.authService.login(dto, getRequestMeta(req));
    res.cookie(
      this.env.sessionCookieName,
      result.rawSessionToken,
      buildSessionCookieOptions(this.env, result.expiresAt),
    );
    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the current session and clear the session cookie' })
  @ApiOkResponse({ type: MessageResponseDto })
  async logout(
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageResponseDto> {
    await this.authService.logout(req.auth?.session.id);
    res.clearCookie(this.env.sessionCookieName, buildSessionCookieOptions(this.env));
    return { message: 'Signed out successfully.' };
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify account email with a single-use token' })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiBadRequestResponse({ description: 'Token is invalid or expired.' })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<MessageResponseDto> {
    await this.authService.verifyEmail(dto);
    return { message: 'Email verified successfully.' };
  }

  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset email' })
  @ApiOkResponse({ type: MessageResponseDto })
  async requestPasswordReset(
    @Body() dto: PasswordResetRequestDto,
  ): Promise<MessageResponseDto> {
    await this.authService.requestPasswordReset(dto);
    return {
      message: 'If an account exists for that email, a password reset link has been queued.',
    };
  }

  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using a single-use reset token' })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiBadRequestResponse({ description: 'Token is invalid or expired.' })
  async confirmPasswordReset(
    @Body() dto: PasswordResetConfirmDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageResponseDto> {
    await this.authService.confirmPasswordReset(dto);
    res.clearCookie(this.env.sessionCookieName, buildSessionCookieOptions(this.env));
    return { message: 'Password has been reset successfully.' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  me(@CurrentUser() user: AuthenticatedUser): AuthSessionResponseDto {
    return { user: this.authService.me(user) };
  }
}
