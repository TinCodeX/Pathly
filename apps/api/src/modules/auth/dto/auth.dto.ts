import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { PersistedRole, UserStatus } from '@pathly/shared';

function normalizeEmailValue({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

function trimStringValue({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class RegisterDto {
  @ApiProperty({ example: 'student@example.edu' })
  @Transform(normalizeEmailValue)
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'StrongPass123!', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  @MaxLength(128, { message: 'Password must be at most 128 characters long.' })
  password!: string;

  @ApiProperty({ example: 'Ada Lovelace', minLength: 2, maxLength: 120 })
  @Transform(trimStringValue)
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters long.' })
  @MaxLength(120, { message: 'Full name must be at most 120 characters long.' })
  fullName!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'student@example.edu' })
  @Transform(normalizeEmailValue)
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @MinLength(1, { message: 'Password is required.' })
  @MaxLength(128)
  password!: string;
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'Single-use email verification token' })
  @Transform(trimStringValue)
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  token!: string;
}

export class PasswordResetRequestDto {
  @ApiProperty({ example: 'student@example.edu' })
  @Transform(normalizeEmailValue)
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @MaxLength(254)
  email!: string;
}

export class PasswordResetConfirmDto {
  @ApiProperty({ description: 'Single-use password reset token' })
  @Transform(trimStringValue)
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  token!: string;

  @ApiProperty({ example: 'NewStrongPass123!', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters long.' })
  @MaxLength(128, { message: 'New password must be at most 128 characters long.' })
  newPassword!: string;
}

export class AuthUserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  fullName!: string;

  @ApiProperty({ enum: Object.values(UserStatus) })
  status!: UserStatus;

  @ApiProperty({ nullable: true, type: String })
  emailVerifiedAt!: string | null;

  @ApiProperty({ enum: Object.values(PersistedRole), isArray: true })
  roles!: PersistedRole[];
}

export class AuthSessionResponseDto {
  @ApiProperty({ type: AuthUserResponseDto })
  user!: AuthUserResponseDto;
}

export class MessageResponseDto {
  @ApiProperty()
  message!: string;
}
