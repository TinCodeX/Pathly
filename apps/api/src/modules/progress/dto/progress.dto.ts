import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { EnrollmentStatus } from '@pathly/shared';
import { PaginationQueryDto } from '../../../common/pagination';

const ENROLLMENT_STATUSES = Object.values(EnrollmentStatus);
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ACTIVITY_KEY_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*$/;

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeSlug({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class EnrollmentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ENROLLMENT_STATUSES })
  @IsOptional()
  @IsIn(ENROLLMENT_STATUSES)
  status?: EnrollmentStatus;
}

export class CreateEnrollmentDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Roadmap ID (or provide roadmapSlug)' })
  @IsOptional()
  @IsUUID('4')
  roadmapId?: string;

  @ApiPropertyOptional({ example: 'backend-engineering-foundations' })
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(100)
  @Matches(SLUG_REGEX, { message: 'roadmapSlug must be lowercase kebab-case.' })
  roadmapSlug?: string;
}

export class ToggleActivityCompletionDto {
  @ApiProperty({ example: 'web-and-git-basics.read-http' })
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(160)
  @Matches(ACTIVITY_KEY_REGEX, {
    message: 'activityKey must follow "<stageKey>.<activitySlug>" lowercase kebab-case format.',
  })
  activityKey!: string;

  @ApiProperty({ description: 'true to mark completed, false to undo completion' })
  @IsBoolean()
  completed!: boolean;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
