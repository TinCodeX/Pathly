import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { DifficultyLevel, RoadmapStatus } from '@pathly/shared';
import { PaginationQueryDto } from '../../../common/pagination';

const DIFFICULTY_LEVELS = Object.values(DifficultyLevel);
const ROADMAP_STATUSES = Object.values(RoadmapStatus);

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
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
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
