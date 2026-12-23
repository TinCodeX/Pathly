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
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CatalogStatus, DemandLevel } from '@pathly/shared';
import { PaginationQueryDto } from '../../../common/pagination';

const CATALOG_STATUSES = Object.values(CatalogStatus);
const DEMAND_LEVELS = Object.values(DemandLevel);
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

export class CatalogQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by name/title/slug' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, description: 'Editors only; defaults to PUBLISHED' })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class RolesQueryDto extends CatalogQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MaxLength(100)
  fieldSlug?: string;

  @ApiPropertyOptional({ enum: DEMAND_LEVELS })
  @IsOptional()
  @IsIn(DEMAND_LEVELS)
  demandLevel?: DemandLevel;
}

export class SkillsQueryDto extends CatalogQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  category?: string;
}

export class UniversitiesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ description: 'Editors only' })
  @IsOptional()
  @Transform(parseBoolQuery)
  @IsBoolean()
  includeInactive?: boolean;
}

export class CreateFieldDto {
  @ApiProperty({ example: 'cloud-engineering' })
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug!: string;

  @ApiProperty({ example: 'Cloud Engineering' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  parentId?: string | null;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, default: CatalogStatus.DRAFT })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateFieldDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  parentId?: string | null;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateRoleDto {
  @ApiProperty({ example: 'cloud-engineer' })
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug!: string;

  @ApiProperty({ example: 'Cloud Engineer' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: DEMAND_LEVELS })
  @IsOptional()
  @IsIn(DEMAND_LEVELS)
  demandLevel?: DemandLevel;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, default: CatalogStatus.DRAFT })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateRoleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ enum: DEMAND_LEVELS, nullable: true })
  @IsOptional()
  @IsIn(DEMAND_LEVELS)
  demandLevel?: DemandLevel | null;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateSkillDto {
  @ApiProperty({ example: 'kubernetes' })
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug!: string;

  @ApiProperty({ example: 'Kubernetes' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES, default: CatalogStatus.PUBLISHED })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class UpdateSkillDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeSlug)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(SLUG_REGEX, { message: 'Slug must be lowercase kebab-case.' })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  category?: string | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ enum: CATALOG_STATUSES })
  @IsOptional()
  @IsIn(CATALOG_STATUSES)
  status?: CatalogStatus;
}

export class CreateUniversityDto {
  @ApiProperty({ example: 'University of Toronto' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name!: string;

  @ApiProperty({ example: 'Canada' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country!: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'https://www.utoronto.ca' })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  websiteUrl?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateUniversityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ maxLength: 100, nullable: true })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  websiteUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
