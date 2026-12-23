import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AcademicLevel, SkillProficiency } from '@pathly/shared';

const ACADEMIC_LEVELS = Object.values(AcademicLevel);
const SKILL_PROFICIENCIES = Object.values(SkillProficiency);

function trimOrUndefined({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export class StudentSkillInputDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID('4')
  skillId!: string;

  @ApiPropertyOptional({ enum: SKILL_PROFICIENCIES, default: SkillProficiency.BEGINNER })
  @IsOptional()
  @IsIn(SKILL_PROFICIENCIES)
  proficiency?: SkillProficiency;
}

export class StudentInterestInputDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID('4')
  fieldId!: string;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  priority?: number;
}

export class UpdateMeDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  universityId?: string | null;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @IsOptional()
  @Transform(trimOrUndefined)
  @IsString()
  @MaxLength(120)
  major?: string | null;

  @ApiPropertyOptional({ enum: ACADEMIC_LEVELS, nullable: true })
  @IsOptional()
  @IsIn(ACADEMIC_LEVELS)
  academicLevel?: AcademicLevel | null;

  @ApiPropertyOptional({ minimum: 1950, maximum: 2100, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1950)
  @Max(2100)
  graduationYear?: number | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(trimOrUndefined)
  @IsString()
  @MaxLength(1000)
  bio?: string | null;

  @ApiPropertyOptional({ minimum: 1, maximum: 120, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  weeklyHoursGoal?: number | null;

  @ApiPropertyOptional({ example: 'en', maxLength: 16 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(16)
  preferredLanguage?: string;

  @ApiPropertyOptional({ description: 'Marks onboarding completed if not already set' })
  @IsOptional()
  @IsBoolean()
  completeOnboarding?: boolean;

  @ApiPropertyOptional({ type: [StudentSkillInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => StudentSkillInputDto)
  skills?: StudentSkillInputDto[];

  @ApiPropertyOptional({ type: [StudentInterestInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => StudentInterestInputDto)
  interests?: StudentInterestInputDto[];
}
