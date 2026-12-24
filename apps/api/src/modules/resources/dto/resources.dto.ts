import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  CatalogStatus,
  DifficultyLevel,
  ReportStatus,
  ResourceCost,
  ResourceReportReason,
  ResourceType,
  VerificationStatus,
} from '@pathly/shared';
import { PaginationQueryDto } from '../../../common/pagination';

const CATALOG_STATUSES = Object.values(CatalogStatus);
const DIFFICULTY_LEVELS = Object.values(DifficultyLevel);
const RESOURCE_COSTS = Object.values(ResourceCost);
const RESOURCE_TYPES = Object.values(ResourceType);
const VERIFICATION_STATUSES = Object.values(VerificationStatus);
const REPORT_REASONS = Object.values(ResourceReportReason);
const REPORT_STATUSES = Object.values(ReportStatus);

function trimString({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeSlug({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class ResourcesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: RESOURCE_TYPES })
  @IsOptional()
  @IsIn(RESOURCE_TYPES)
  type?: ResourceType;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ enum: RESOURCE_COSTS })
  @IsOptional()
  @IsIn(RESOURCE_COSTS)
  costType?: ResourceCost;

  @ApiPropertyOptional({ enum: VERIFICATION_STATUSES })
  @IsOptional()
  @IsIn(VERIFICATION_STATUSES)
  verificationStatus?: VerificationStatus;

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
  skillSlug?: string;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, description: 'Editors only; defaults to PUBLISHED' })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class CreateResourceDto {
  @ApiProperty()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' })
  @Transform(trimString)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  url!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  provider?: string;

  @ApiProperty({ enum: RESOURCE_TYPES })
  @IsIn(RESOURCE_TYPES)
  type!: ResourceType;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS, default: DifficultyLevel.BEGINNER })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ enum: RESOURCE_COSTS, default: ResourceCost.FREE })
  @IsOptional()
  @IsIn(RESOURCE_COSTS)
  costType?: ResourceCost;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  estimatedMinutes?: number;

  @ApiPropertyOptional({ default: 'en', maxLength: 16 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(16)
  language?: string;

  @ApiPropertyOptional({ enum: VERIFICATION_STATUSES, default: VerificationStatus.PENDING })
  @IsOptional()
  @IsIn(VERIFICATION_STATUSES)
  verificationStatus?: VerificationStatus;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, default: CatalogStatus.PUBLISHED })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class UpdateResourceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  url?: string;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  provider?: string | null;

  @ApiPropertyOptional({ enum: RESOURCE_TYPES })
  @IsOptional()
  @IsIn(RESOURCE_TYPES)
  type?: ResourceType;

  @ApiPropertyOptional({ enum: DIFFICULTY_LEVELS })
  @IsOptional()
  @IsIn(DIFFICULTY_LEVELS)
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ enum: RESOURCE_COSTS })
  @IsOptional()
  @IsIn(RESOURCE_COSTS)
  costType?: ResourceCost;

  @ApiPropertyOptional({ minimum: 1, maximum: 10000, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  estimatedMinutes?: number | null;

  @ApiPropertyOptional({ enum: VERIFICATION_STATUSES })
  @IsOptional()
  @IsIn(VERIFICATION_STATUSES)
  verificationStatus?: VerificationStatus;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class CreateBookmarkDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  resourceId!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CreateResourceReportDto {
  @ApiProperty({ enum: REPORT_REASONS })
  @IsIn(REPORT_REASONS)
  reason!: ResourceReportReason;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  details?: string;
}

export class AdminReportsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: [...REPORT_STATUSES, 'ALL'], default: ReportStatus.OPEN })
  @IsOptional()
  @IsIn([...REPORT_STATUSES, 'ALL'])
  status?: ReportStatus | 'ALL';

  @ApiPropertyOptional({ enum: REPORT_REASONS })
  @IsOptional()
  @IsIn(REPORT_REASONS)
  reason?: ResourceReportReason;
}

export class UpdateReportDto {
  @ApiProperty({ enum: [ReportStatus.IN_REVIEW, ReportStatus.RESOLVED, ReportStatus.DISMISSED] })
  @IsIn([ReportStatus.IN_REVIEW, ReportStatus.RESOLVED, ReportStatus.DISMISSED])
  status!: 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  resolutionNote?: string | null;
}
