-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_DELETION', 'DELETED');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'CONTENT_ADMIN', 'MODERATOR', 'SYSTEM_ADMIN');

-- CreateEnum
CREATE TYPE "AuthTokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "AcademicLevel" AS ENUM ('HIGH_SCHOOL', 'UNDERGRADUATE', 'GRADUATE', 'SELF_LEARNER', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DemandLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'VERY_HIGH');

-- CreateEnum
CREATE TYPE "SkillImportance" AS ENUM ('CORE', 'RECOMMENDED', 'OPTIONAL');

-- CreateEnum
CREATE TYPE "SkillProficiency" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "DifficultyLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "RoadmapStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('RESOURCE', 'EXTERNAL_TASK', 'MILESTONE_CHECK');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('ARTICLE', 'VIDEO', 'COURSE', 'DOCUMENTATION', 'BOOK', 'REPOSITORY', 'PROJECT', 'TOOL', 'OTHER');

-- CreateEnum
CREATE TYPE "ResourceCost" AS ENUM ('FREE', 'FREEMIUM', 'PAID');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'BROKEN', 'DEPRECATED');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'DROPPED');

-- CreateEnum
CREATE TYPE "ResourceReportReason" AS ENUM ('BROKEN_LINK', 'OUTDATED', 'INACCURATE', 'DUPLICATE', 'PAYWALLED', 'INAPPROPRIATE', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "email_verified_at" TIMESTAMPTZ(3),
    "deletion_requested_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "Role" NOT NULL,
    "granted_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "AuthTokenType" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "universities" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "city" TEXT,
    "website_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "university_id" UUID,
    "major" TEXT,
    "academic_level" "AcademicLevel",
    "graduation_year" INTEGER,
    "bio" TEXT,
    "weekly_hours_goal" INTEGER,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "onboarding_completed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "technology_fields" (
    "id" UUID NOT NULL,
    "parent_id" UUID,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "CatalogStatus" NOT NULL DEFAULT 'DRAFT',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "technology_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_roles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "demand_level" "DemandLevel",
    "status" "CatalogStatus" NOT NULL DEFAULT 'DRAFT',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "career_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT,
    "status" "CatalogStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_skills" (
    "field_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "importance" "SkillImportance" NOT NULL DEFAULT 'CORE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "field_skills_pkey" PRIMARY KEY ("field_id","skill_id")
);

-- CreateTable
CREATE TABLE "career_role_fields" (
    "career_role_id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_role_fields_pkey" PRIMARY KEY ("career_role_id","field_id")
);

-- CreateTable
CREATE TABLE "career_role_skills" (
    "career_role_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "importance" "SkillImportance" NOT NULL DEFAULT 'CORE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_role_skills_pkey" PRIMARY KEY ("career_role_id","skill_id")
);

-- CreateTable
CREATE TABLE "student_skills" (
    "student_profile_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "proficiency" "SkillProficiency" NOT NULL DEFAULT 'BEGINNER',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "student_skills_pkey" PRIMARY KEY ("student_profile_id","skill_id")
);

-- CreateTable
CREATE TABLE "student_interests" (
    "student_profile_id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_interests_pkey" PRIMARY KEY ("student_profile_id","field_id")
);

-- CreateTable
CREATE TABLE "stage_skills" (
    "stage_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stage_skills_pkey" PRIMARY KEY ("stage_id","skill_id")
);

-- CreateTable
CREATE TABLE "resource_skills" (
    "resource_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_skills_pkey" PRIMARY KEY ("resource_id","skill_id")
);

-- CreateTable
CREATE TABLE "resource_fields" (
    "resource_id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_fields_pkey" PRIMARY KEY ("resource_id","field_id")
);

-- CreateTable
CREATE TABLE "roadmaps" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "field_id" UUID,
    "career_role_id" UUID,
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
    "estimated_hours" INTEGER,
    "status" "RoadmapStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "roadmaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmap_versions" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "status" "RoadmapStatus" NOT NULL DEFAULT 'DRAFT',
    "changelog" TEXT,
    "published_at" TIMESTAMPTZ(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "roadmap_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stages" (
    "id" UUID NOT NULL,
    "roadmap_version_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "estimated_hours" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_prerequisites" (
    "stage_id" UUID NOT NULL,
    "prerequisite_stage_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stage_prerequisites_pkey" PRIMARY KEY ("stage_id","prerequisite_stage_id")
);

-- CreateTable
CREATE TABLE "learning_resources" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "normalized_url" TEXT NOT NULL,
    "description" TEXT,
    "provider" TEXT,
    "type" "ResourceType" NOT NULL,
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
    "cost_type" "ResourceCost" NOT NULL DEFAULT 'FREE',
    "estimated_minutes" INTEGER,
    "language" TEXT NOT NULL DEFAULT 'en',
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verified_at" TIMESTAMPTZ(3),
    "verified_by_id" UUID,
    "last_checked_at" TIMESTAMPTZ(3),
    "status" "CatalogStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "learning_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_activities" (
    "id" UUID NOT NULL,
    "stage_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "ActivityType" NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "estimated_minutes" INTEGER,
    "resource_id" UUID,
    "external_url" TEXT,
    "instructions" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stage_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "roadmap_version_id" UUID NOT NULL,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "enrolled_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(3),
    "last_activity_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_completions" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "stage_key" TEXT NOT NULL,
    "activity_key" TEXT NOT NULL,
    "stage_activity_id" UUID,
    "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "activity_completions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_completions" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "stage_key" TEXT NOT NULL,
    "stage_id" UUID,
    "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stage_completions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookmarks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "resource_id" UUID NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_reports" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "resource_id" UUID NOT NULL,
    "reason" "ResourceReportReason" NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "resolution_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "resource_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_email_verified_at_idx" ON "users"("email_verified_at");

-- CreateIndex
CREATE INDEX "users_deletion_requested_at_idx" ON "users"("deletion_requested_at");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "user_roles_user_id_idx" ON "user_roles"("user_id");

-- CreateIndex
CREATE INDEX "user_roles_role_idx" ON "user_roles"("role");

-- CreateIndex
CREATE INDEX "user_roles_granted_by_id_idx" ON "user_roles"("granted_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_user_id_role_key" ON "user_roles"("user_id", "role");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "sessions_revoked_at_idx" ON "sessions"("revoked_at");

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "auth_tokens_user_id_idx" ON "auth_tokens"("user_id");

-- CreateIndex
CREATE INDEX "auth_tokens_type_expires_at_idx" ON "auth_tokens"("type", "expires_at");

-- CreateIndex
CREATE INDEX "auth_tokens_used_at_idx" ON "auth_tokens"("used_at");

-- CreateIndex
CREATE INDEX "universities_country_idx" ON "universities"("country");

-- CreateIndex
CREATE INDEX "universities_is_active_idx" ON "universities"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "universities_name_country_key" ON "universities"("name", "country");

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles"("user_id");

-- CreateIndex
CREATE INDEX "student_profiles_university_id_idx" ON "student_profiles"("university_id");

-- CreateIndex
CREATE INDEX "student_profiles_academic_level_idx" ON "student_profiles"("academic_level");

-- CreateIndex
CREATE INDEX "student_profiles_graduation_year_idx" ON "student_profiles"("graduation_year");

-- CreateIndex
CREATE UNIQUE INDEX "technology_fields_slug_key" ON "technology_fields"("slug");

-- CreateIndex
CREATE INDEX "technology_fields_parent_id_idx" ON "technology_fields"("parent_id");

-- CreateIndex
CREATE INDEX "technology_fields_status_idx" ON "technology_fields"("status");

-- CreateIndex
CREATE INDEX "technology_fields_parent_id_sort_order_idx" ON "technology_fields"("parent_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "career_roles_slug_key" ON "career_roles"("slug");

-- CreateIndex
CREATE INDEX "career_roles_status_idx" ON "career_roles"("status");

-- CreateIndex
CREATE INDEX "career_roles_demand_level_idx" ON "career_roles"("demand_level");

-- CreateIndex
CREATE INDEX "career_roles_sort_order_idx" ON "career_roles"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "skills_slug_key" ON "skills"("slug");

-- CreateIndex
CREATE INDEX "skills_category_idx" ON "skills"("category");

-- CreateIndex
CREATE INDEX "skills_status_idx" ON "skills"("status");

-- CreateIndex
CREATE INDEX "field_skills_skill_id_idx" ON "field_skills"("skill_id");

-- CreateIndex
CREATE INDEX "career_role_fields_field_id_idx" ON "career_role_fields"("field_id");

-- CreateIndex
CREATE INDEX "career_role_skills_skill_id_idx" ON "career_role_skills"("skill_id");

-- CreateIndex
CREATE INDEX "student_skills_skill_id_idx" ON "student_skills"("skill_id");

-- CreateIndex
CREATE INDEX "student_skills_proficiency_idx" ON "student_skills"("proficiency");

-- CreateIndex
CREATE INDEX "student_interests_field_id_idx" ON "student_interests"("field_id");

-- CreateIndex
CREATE INDEX "stage_skills_skill_id_idx" ON "stage_skills"("skill_id");

-- CreateIndex
CREATE INDEX "resource_skills_skill_id_idx" ON "resource_skills"("skill_id");

-- CreateIndex
CREATE INDEX "resource_fields_field_id_idx" ON "resource_fields"("field_id");

-- CreateIndex
CREATE UNIQUE INDEX "roadmaps_slug_key" ON "roadmaps"("slug");

-- CreateIndex
CREATE INDEX "roadmaps_field_id_idx" ON "roadmaps"("field_id");

-- CreateIndex
CREATE INDEX "roadmaps_career_role_id_idx" ON "roadmaps"("career_role_id");

-- CreateIndex
CREATE INDEX "roadmaps_difficulty_idx" ON "roadmaps"("difficulty");

-- CreateIndex
CREATE INDEX "roadmaps_status_idx" ON "roadmaps"("status");

-- CreateIndex
CREATE INDEX "roadmaps_created_by_id_idx" ON "roadmaps"("created_by_id");

-- CreateIndex
CREATE INDEX "roadmaps_created_at_idx" ON "roadmaps"("created_at");

-- CreateIndex
CREATE INDEX "roadmap_versions_roadmap_id_idx" ON "roadmap_versions"("roadmap_id");

-- CreateIndex
CREATE INDEX "roadmap_versions_status_idx" ON "roadmap_versions"("status");

-- CreateIndex
CREATE INDEX "roadmap_versions_published_at_idx" ON "roadmap_versions"("published_at");

-- CreateIndex
CREATE INDEX "roadmap_versions_created_by_id_idx" ON "roadmap_versions"("created_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "roadmap_versions_roadmap_id_version_number_key" ON "roadmap_versions"("roadmap_id", "version_number");

-- CreateIndex
CREATE INDEX "stages_roadmap_version_id_idx" ON "stages"("roadmap_version_id");

-- CreateIndex
CREATE INDEX "stages_key_idx" ON "stages"("key");

-- CreateIndex
CREATE UNIQUE INDEX "stages_roadmap_version_id_position_key" ON "stages"("roadmap_version_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "stages_roadmap_version_id_key_key" ON "stages"("roadmap_version_id", "key");

-- CreateIndex
CREATE INDEX "stage_prerequisites_prerequisite_stage_id_idx" ON "stage_prerequisites"("prerequisite_stage_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_resources_normalized_url_key" ON "learning_resources"("normalized_url");

-- CreateIndex
CREATE INDEX "learning_resources_type_idx" ON "learning_resources"("type");

-- CreateIndex
CREATE INDEX "learning_resources_difficulty_idx" ON "learning_resources"("difficulty");

-- CreateIndex
CREATE INDEX "learning_resources_cost_type_idx" ON "learning_resources"("cost_type");

-- CreateIndex
CREATE INDEX "learning_resources_verification_status_idx" ON "learning_resources"("verification_status");

-- CreateIndex
CREATE INDEX "learning_resources_status_idx" ON "learning_resources"("status");

-- CreateIndex
CREATE INDEX "learning_resources_verified_at_idx" ON "learning_resources"("verified_at");

-- CreateIndex
CREATE INDEX "learning_resources_verified_by_id_idx" ON "learning_resources"("verified_by_id");

-- CreateIndex
CREATE INDEX "learning_resources_created_by_id_idx" ON "learning_resources"("created_by_id");

-- CreateIndex
CREATE INDEX "learning_resources_created_at_idx" ON "learning_resources"("created_at");

-- CreateIndex
CREATE INDEX "stage_activities_stage_id_idx" ON "stage_activities"("stage_id");

-- CreateIndex
CREATE INDEX "stage_activities_type_idx" ON "stage_activities"("type");

-- CreateIndex
CREATE INDEX "stage_activities_resource_id_idx" ON "stage_activities"("resource_id");

-- CreateIndex
CREATE INDEX "stage_activities_is_required_idx" ON "stage_activities"("is_required");

-- CreateIndex
CREATE UNIQUE INDEX "stage_activities_stage_id_key_key" ON "stage_activities"("stage_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "stage_activities_stage_id_position_key" ON "stage_activities"("stage_id", "position");

-- CreateIndex
CREATE INDEX "enrollments_user_id_idx" ON "enrollments"("user_id");

-- CreateIndex
CREATE INDEX "enrollments_roadmap_id_idx" ON "enrollments"("roadmap_id");

-- CreateIndex
CREATE INDEX "enrollments_roadmap_version_id_idx" ON "enrollments"("roadmap_version_id");

-- CreateIndex
CREATE INDEX "enrollments_status_idx" ON "enrollments"("status");

-- CreateIndex
CREATE INDEX "enrollments_user_id_status_idx" ON "enrollments"("user_id", "status");

-- CreateIndex
CREATE INDEX "enrollments_last_activity_at_idx" ON "enrollments"("last_activity_at");

-- CreateIndex
CREATE UNIQUE INDEX "enrollments_user_id_roadmap_id_key" ON "enrollments"("user_id", "roadmap_id");

-- CreateIndex
CREATE INDEX "activity_completions_enrollment_id_idx" ON "activity_completions"("enrollment_id");

-- CreateIndex
CREATE INDEX "activity_completions_stage_key_idx" ON "activity_completions"("stage_key");

-- CreateIndex
CREATE INDEX "activity_completions_stage_activity_id_idx" ON "activity_completions"("stage_activity_id");

-- CreateIndex
CREATE INDEX "activity_completions_completed_at_idx" ON "activity_completions"("completed_at");

-- CreateIndex
CREATE UNIQUE INDEX "activity_completions_enrollment_id_activity_key_key" ON "activity_completions"("enrollment_id", "activity_key");

-- CreateIndex
CREATE INDEX "stage_completions_enrollment_id_idx" ON "stage_completions"("enrollment_id");

-- CreateIndex
CREATE INDEX "stage_completions_stage_id_idx" ON "stage_completions"("stage_id");

-- CreateIndex
CREATE INDEX "stage_completions_completed_at_idx" ON "stage_completions"("completed_at");

-- CreateIndex
CREATE UNIQUE INDEX "stage_completions_enrollment_id_stage_key_key" ON "stage_completions"("enrollment_id", "stage_key");

-- CreateIndex
CREATE INDEX "bookmarks_user_id_idx" ON "bookmarks"("user_id");

-- CreateIndex
CREATE INDEX "bookmarks_resource_id_idx" ON "bookmarks"("resource_id");

-- CreateIndex
CREATE INDEX "bookmarks_created_at_idx" ON "bookmarks"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "bookmarks_user_id_resource_id_key" ON "bookmarks"("user_id", "resource_id");

-- CreateIndex
CREATE INDEX "resource_reports_user_id_idx" ON "resource_reports"("user_id");

-- CreateIndex
CREATE INDEX "resource_reports_resource_id_idx" ON "resource_reports"("resource_id");

-- CreateIndex
CREATE INDEX "resource_reports_status_idx" ON "resource_reports"("status");

-- CreateIndex
CREATE INDEX "resource_reports_reason_idx" ON "resource_reports"("reason");

-- CreateIndex
CREATE INDEX "resource_reports_reviewed_by_id_idx" ON "resource_reports"("reviewed_by_id");

-- CreateIndex
CREATE INDEX "resource_reports_created_at_idx" ON "resource_reports"("created_at");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_granted_by_id_fkey" FOREIGN KEY ("granted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "technology_fields" ADD CONSTRAINT "technology_fields_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "technology_fields"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_skills" ADD CONSTRAINT "field_skills_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "technology_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_skills" ADD CONSTRAINT "field_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_role_fields" ADD CONSTRAINT "career_role_fields_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_role_fields" ADD CONSTRAINT "career_role_fields_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "technology_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_role_skills" ADD CONSTRAINT "career_role_skills_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_role_skills" ADD CONSTRAINT "career_role_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_skills" ADD CONSTRAINT "student_skills_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_skills" ADD CONSTRAINT "student_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_interests" ADD CONSTRAINT "student_interests_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_interests" ADD CONSTRAINT "student_interests_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "technology_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_skills" ADD CONSTRAINT "stage_skills_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_skills" ADD CONSTRAINT "stage_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_skills" ADD CONSTRAINT "resource_skills_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "learning_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_skills" ADD CONSTRAINT "resource_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_fields" ADD CONSTRAINT "resource_fields_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "learning_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_fields" ADD CONSTRAINT "resource_fields_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "technology_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "technology_fields"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmaps" ADD CONSTRAINT "roadmaps_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_versions" ADD CONSTRAINT "roadmap_versions_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_versions" ADD CONSTRAINT "roadmap_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_roadmap_version_id_fkey" FOREIGN KEY ("roadmap_version_id") REFERENCES "roadmap_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_prerequisites" ADD CONSTRAINT "stage_prerequisites_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_prerequisites" ADD CONSTRAINT "stage_prerequisites_prerequisite_stage_id_fkey" FOREIGN KEY ("prerequisite_stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_activities" ADD CONSTRAINT "stage_activities_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_activities" ADD CONSTRAINT "stage_activities_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "learning_resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "roadmaps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_roadmap_version_id_fkey" FOREIGN KEY ("roadmap_version_id") REFERENCES "roadmap_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_completions" ADD CONSTRAINT "activity_completions_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_completions" ADD CONSTRAINT "activity_completions_stage_activity_id_fkey" FOREIGN KEY ("stage_activity_id") REFERENCES "stage_activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_completions" ADD CONSTRAINT "stage_completions_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_completions" ADD CONSTRAINT "stage_completions_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "learning_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_reports" ADD CONSTRAINT "resource_reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_reports" ADD CONSTRAINT "resource_reports_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "learning_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_reports" ADD CONSTRAINT "resource_reports_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ============================================================================
-- PostgreSQL-Specific Integrity Constraints (not expressible in schema.prisma)
-- ============================================================================

-- 1. Enforce lowercase emails at the DB layer
ALTER TABLE "users"
  ADD CONSTRAINT "users_email_lowercase_check"
  CHECK ("email" = lower("email"));

-- 2. Enforce no self-parenting and max 1-level subfield hierarchy on technology_fields
ALTER TABLE "technology_fields"
  ADD CONSTRAINT "technology_fields_no_self_parent_check"
  CHECK ("parent_id" IS NULL OR "parent_id" <> "id");

CREATE OR REPLACE FUNCTION enforce_technology_field_max_depth()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."parent_id" IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM "technology_fields" p
      WHERE p."id" = NEW."parent_id" AND p."parent_id" IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'technology_fields supports at most one level of subfields';
    END IF;
    IF EXISTS (
      SELECT 1 FROM "technology_fields" c
      WHERE c."parent_id" = NEW."id"
    ) THEN
      RAISE EXCEPTION 'A field that already has subfields cannot become a subfield';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_technology_fields_max_depth"
  BEFORE INSERT OR UPDATE OF "parent_id" ON "technology_fields"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_technology_field_max_depth();

-- 3. Roadmap version numbering + at most one PUBLISHED version per roadmap
ALTER TABLE "roadmap_versions"
  ADD CONSTRAINT "roadmap_versions_number_positive_check"
  CHECK ("version_number" >= 1);

CREATE UNIQUE INDEX "roadmap_versions_one_published_per_roadmap_idx"
  ON "roadmap_versions" ("roadmap_id")
  WHERE "status" = 'PUBLISHED';

-- 4. Stage position and estimated hours bounds
ALTER TABLE "stages"
  ADD CONSTRAINT "stages_position_positive_check"
  CHECK ("position" >= 1),
  ADD CONSTRAINT "stages_estimated_hours_non_negative_check"
  CHECK ("estimated_hours" IS NULL OR "estimated_hours" >= 0);

-- 5. Stage prerequisite self-loop guard (multi-node cycle detection enforced at service layer)
ALTER TABLE "stage_prerequisites"
  ADD CONSTRAINT "stage_prerequisites_no_self_loop_check"
  CHECK ("stage_id" <> "prerequisite_stage_id");

-- 6. StageActivity position + target-matching-type constraint
ALTER TABLE "stage_activities"
  ADD CONSTRAINT "stage_activities_position_positive_check"
  CHECK ("position" >= 1),
  ADD CONSTRAINT "stage_activities_target_matches_type_check"
  CHECK (
    ("type" = 'RESOURCE' AND "resource_id" IS NOT NULL AND "external_url" IS NULL) OR
    ("type" = 'EXTERNAL_TASK' AND "resource_id" IS NULL AND "external_url" IS NOT NULL) OR
    ("type" = 'MILESTONE_CHECK' AND "resource_id" IS NULL)
  );

-- 7. Enforce at most one OPEN report per (user_id, resource_id)
CREATE UNIQUE INDEX "resource_reports_one_open_per_user_resource_idx"
  ON "resource_reports" ("user_id", "resource_id")
  WHERE "status" = 'OPEN';
