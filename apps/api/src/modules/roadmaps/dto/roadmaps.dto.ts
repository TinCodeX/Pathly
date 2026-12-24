import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ActivityType, DifficultyLevel, RoadmapStatus } from '@pathly/shared';
import { PaginationQueryDto } from '../../../common/pagination';

const DIFFICULTY_LEVELS = Object.values(DifficultyLevel);
const ROADMAP_STATUSES = Object.values(RoadmapStatus);
const ACTIVITY_TYPES = Object.values(ActivityType);
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ACTIVITY_KEY_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*$/;

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeSlug({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

function parseBoolQuery({ value }: { value: unknown }): unknown {
  if (value === undefined || value === '') return undefined;
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0') return false;
  return value;
}

export class RoadmapsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(100)
  fieldSlug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(100)
  roleSlug?: string;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({
    enum: [...ROADMAP_STATUSES, 'ALL'],
    description: 'Editors only; public/students always receive PUBLISHED',
  })
  @IsOptional()
  @IsIn([...ROADMAP_STATUSES, 'ALL'])
  status?: RoadmapStatus | 'ALL';
}

export class RoadmapDetailQueryDto {
  @ApiPropertyOptional({ description: 'Editors only: inspect a specific version number' })
  @IsOptional()
  @Transform(({ value }) => (value === undefined || value === '' ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  version?: number;

  @ApiPropertyOptional({ description: 'Editors only: include/prefer latest draft version' })
  @IsOptional()
  @Transform(parseBoolQuery)
  @IsBoolean()
  includeDraft?: boolean;
}

export class CreateRoadmapDto {
  @ApiProperty({ example: 'frontend-foundations' })
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug!: string;

  @ApiProperty({ example: 'Frontend Engineering Foundations' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  fieldId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  careerRoleId?: string | null;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS, default: DifficultyLevel.BEGINNER })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ minimum: 0, maximum: 5000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  estimatedHours?: number;

  @ApiPropertyOptional({ description: 'Create initial draft v1 automatically', default: true })
  @IsOptional()
  @IsBoolean()
  createInitialVersion?: boolean;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  initialChangelog?: string;
}

export class UpdateRoadmapDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  fieldId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  careerRoleId?: string | null;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ minimum: 0, maximum: 5000, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  estimatedHours?: number | null;

  @ApiPropertyOptional({ enum: ['DRAFT', 'ARCHIVED'], description: 'Use publish endpoint to publish' })
  @IsOptional()
  @IsIn([RoadmapStatus.DRAFT, RoadmapStatus.ARCHIVED])
  status?: 'DRAFT' | 'ARCHIVED';
}

export class CreateRoadmapVersionDto {
  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  changelog?: string;
}

export class UpdateRoadmapVersionDto {
  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  changelog?: string | null;
}

export class CreateStageDto {
  @ApiProperty({ example: 'web-basics' })
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Stage key must be lowercase kebab-case.' })
  key!: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  position!: number;

  @ApiProperty({ example: 'Web Basics' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 2000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2000)
  estimatedHours?: number;
}

export class UpdateStageDto {
  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ minimum: 0, maximum: 2000, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2000)
  estimatedHours?: number | null;
}

export class AddStagePrerequisiteDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  prerequisiteStageId!: string;
}

export class CreateStageActivityDto {
  @ApiProperty({ example: 'web-basics.read-http' })
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(160)
  @Matches(ACTIVITY_KEY_REGEX, {
    message: 'Activity key must follow "<stageKey>.<activitySlug>" lowercase kebab-case format.',
  })
  key!: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  position!: number;

  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({ enum: ACTIVITY_TYPES })
  @IsIn(ACTIVITY_TYPES)
  type!: ActivityType;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  estimatedMinutes?: number;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  resourceId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  externalUrl?: string | null;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  instructions?: string;
}

export class UpdateStageActivityDto {
  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ enum: ACTIVITY_TYPES })
  @IsOptional()
  @IsIn(ACTIVITY_TYPES)
  type?: ActivityType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  estimatedMinutes?: number | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  resourceId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  externalUrl?: string | null;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  instructions?: string | null;
}
