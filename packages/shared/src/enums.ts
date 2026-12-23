// Shared domain enums matching @pathly/database (Prisma schema) plus app-level GUEST role.
// Implemented as `const` objects + union types so they are runtime-safe and compatible with
// Node native TypeScript type stripping as well as strict TS builds.

export const Role = {
  GUEST: 'GUEST',
  STUDENT: 'STUDENT',
  MODERATOR: 'MODERATOR',
  CONTENT_ADMIN: 'CONTENT_ADMIN',
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const PersistedRole = {
  STUDENT: 'STUDENT',
  MODERATOR: 'MODERATOR',
  CONTENT_ADMIN: 'CONTENT_ADMIN',
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
} as const;
export type PersistedRole = (typeof PersistedRole)[keyof typeof PersistedRole];

export const PERSISTED_ROLES: readonly PersistedRole[] = [
  PersistedRole.STUDENT,
  PersistedRole.MODERATOR,
  PersistedRole.CONTENT_ADMIN,
  PersistedRole.SYSTEM_ADMIN,
] as const;

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  PENDING_DELETION: 'PENDING_DELETION',
  DELETED: 'DELETED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const AuthTokenType = {
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
} as const;
export type AuthTokenType = (typeof AuthTokenType)[keyof typeof AuthTokenType];

export const AcademicLevel = {
  HIGH_SCHOOL: 'HIGH_SCHOOL',
  UNDERGRADUATE: 'UNDERGRADUATE',
  GRADUATE: 'GRADUATE',
  SELF_LEARNER: 'SELF_LEARNER',
  PROFESSIONAL: 'PROFESSIONAL',
} as const;
export type AcademicLevel = (typeof AcademicLevel)[keyof typeof AcademicLevel];

export const CatalogStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type CatalogStatus = (typeof CatalogStatus)[keyof typeof CatalogStatus];

export const DemandLevel = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  VERY_HIGH: 'VERY_HIGH',
} as const;
export type DemandLevel = (typeof DemandLevel)[keyof typeof DemandLevel];

export const SkillImportance = {
  CORE: 'CORE',
  RECOMMENDED: 'RECOMMENDED',
  OPTIONAL: 'OPTIONAL',
} as const;
export type SkillImportance = (typeof SkillImportance)[keyof typeof SkillImportance];

export const SkillProficiency = {
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  ADVANCED: 'ADVANCED',
} as const;
export type SkillProficiency = (typeof SkillProficiency)[keyof typeof SkillProficiency];

export const DifficultyLevel = {
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  ADVANCED: 'ADVANCED',
} as const;
export type DifficultyLevel = (typeof DifficultyLevel)[keyof typeof DifficultyLevel];

export const RoadmapStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type RoadmapStatus = (typeof RoadmapStatus)[keyof typeof RoadmapStatus];

export const ActivityType = {
  RESOURCE: 'RESOURCE',
  EXTERNAL_TASK: 'EXTERNAL_TASK',
  MILESTONE_CHECK: 'MILESTONE_CHECK',
} as const;
export type ActivityType = (typeof ActivityType)[keyof typeof ActivityType];

export const ResourceType = {
  ARTICLE: 'ARTICLE',
  VIDEO: 'VIDEO',
  COURSE: 'COURSE',
  DOCUMENTATION: 'DOCUMENTATION',
  BOOK: 'BOOK',
  REPOSITORY: 'REPOSITORY',
  PROJECT: 'PROJECT',
  TOOL: 'TOOL',
  OTHER: 'OTHER',
} as const;
export type ResourceType = (typeof ResourceType)[keyof typeof ResourceType];

export const ResourceCost = {
  FREE: 'FREE',
  FREEMIUM: 'FREEMIUM',
  PAID: 'PAID',
} as const;
export type ResourceCost = (typeof ResourceCost)[keyof typeof ResourceCost];

export const VerificationStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  BROKEN: 'BROKEN',
  DEPRECATED: 'DEPRECATED',
} as const;
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const EnrollmentStatus = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  DROPPED: 'DROPPED',
} as const;
export type EnrollmentStatus = (typeof EnrollmentStatus)[keyof typeof EnrollmentStatus];

export const ResourceReportReason = {
  BROKEN_LINK: 'BROKEN_LINK',
  OUTDATED: 'OUTDATED',
  INACCURATE: 'INACCURATE',
  DUPLICATE: 'DUPLICATE',
  PAYWALLED: 'PAYWALLED',
  INAPPROPRIATE: 'INAPPROPRIATE',
  OTHER: 'OTHER',
} as const;
export type ResourceReportReason = (typeof ResourceReportReason)[keyof typeof ResourceReportReason];

export const ReportStatus = {
  OPEN: 'OPEN',
  IN_REVIEW: 'IN_REVIEW',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
} as const;
export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];
