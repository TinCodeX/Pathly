import crypto from 'crypto';
import {
  ActivityType,
  CatalogStatus,
  DemandLevel,
  DifficultyLevel,
  PrismaClient,
  ResourceCost,
  ResourceType,
  RoadmapStatus,
  Role,
  SkillImportance,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(plain: string): string {
  // Uses Node built-in scrypt (no external native dependency needed for seeding).
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function normalizeUrl(raw: string): string {
  const url = new URL(raw.trim());
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1);
  }
  return url.toString();
}

async function seedSystemAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@pathly.local').trim().toLowerCase();
  const fullName = (process.env.SEED_ADMIN_NAME ?? 'Pathly System Admin').trim();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe!PathlyAdmin2026';

  const existing = await prisma.user.findUnique({ where: { email } });
  const admin = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { fullName, status: UserStatus.ACTIVE },
      })
    : await prisma.user.create({
        data: {
          email,
          fullName,
          passwordHash: hashPassword(password),
          status: UserStatus.ACTIVE,
          emailVerifiedAt: new Date(),
        },
      });

  await prisma.userRole.upsert({
    where: { userId_role: { userId: admin.id, role: Role.SYSTEM_ADMIN } },
    update: {},
    create: {
      userId: admin.id,
      role: Role.SYSTEM_ADMIN,
      grantedById: admin.id,
    },
  });

  if (!process.env.SEED_ADMIN_PASSWORD && !existing) {
    console.warn(
      `[seed] Created default SYSTEM_ADMIN "${email}". Set SEED_ADMIN_PASSWORD and rotate immediately outside local dev.`,
    );
  }

  return admin;
}

async function seedUniversities() {
  const entries = [
    { name: 'Massachusetts Institute of Technology', country: 'United States', city: 'Cambridge', websiteUrl: 'https://www.mit.edu' },
    { name: 'Stanford University', country: 'United States', city: 'Stanford', websiteUrl: 'https://www.stanford.edu' },
    { name: 'University of Oxford', country: 'United Kingdom', city: 'Oxford', websiteUrl: 'https://www.ox.ac.uk' },
    { name: 'ETH Zurich', country: 'Switzerland', city: 'Zurich', websiteUrl: 'https://ethz.ch' },
    { name: 'National University of Singapore', country: 'Singapore', city: 'Singapore', websiteUrl: 'https://nus.edu.sg' },
  ];

  for (const uni of entries) {
    await prisma.university.upsert({
      where: { name_country: { name: uni.name, country: uni.country } },
      update: { city: uni.city, websiteUrl: uni.websiteUrl, isActive: true },
      create: uni,
    });
  }
}

async function seedSkills() {
  const entries = [
    { slug: 'git', name: 'Git & Version Control', category: 'Foundations' },
    { slug: 'linux', name: 'Linux & CLI', category: 'Foundations' },
    { slug: 'http-networking', name: 'HTTP & Computer Networking', category: 'Foundations' },
    { slug: 'sql', name: 'SQL & Relational Databases', category: 'Data' },
    { slug: 'typescript', name: 'TypeScript', category: 'Programming' },
    { slug: 'python', name: 'Python', category: 'Programming' },
    { slug: 'data-structures-algorithms', name: 'Data Structures & Algorithms', category: 'Computer Science' },
    { slug: 'system-design', name: 'System Design', category: 'Architecture' },
    { slug: 'docker', name: 'Docker & Containers', category: 'DevOps' },
    { slug: 'machine-learning', name: 'Machine Learning Fundamentals', category: 'AI' },
    { slug: 'deep-learning', name: 'Deep Learning', category: 'AI' },
    { slug: 'web-security', name: 'Web Application Security', category: 'Security' },
    { slug: 'network-security', name: 'Network Security', category: 'Security' },
  ];

  const bySlug = new Map<string, string>();
  for (const skill of entries) {
    const row = await prisma.skill.upsert({
      where: { slug: skill.slug },
      update: { name: skill.name, category: skill.category, status: CatalogStatus.PUBLISHED },
      create: { ...skill, status: CatalogStatus.PUBLISHED },
    });
    bySlug.set(row.slug, row.id);
  }
  return bySlug;
}

async function seedFields(skillIds: Map<string, string>) {
  const topFields = [
    {
      slug: 'software-engineering',
      name: 'Software Engineering',
      description: 'Designing, building, testing, and maintaining reliable software systems.',
      sortOrder: 1,
      skills: ['git', 'linux', 'http-networking', 'sql', 'typescript', 'data-structures-algorithms', 'system-design', 'docker'],
    },
    {
      slug: 'ai-machine-learning',
      name: 'AI & Machine Learning',
      description: 'Building predictive models, intelligent systems, and data-driven pipelines.',
      sortOrder: 2,
      skills: ['python', 'sql', 'data-structures-algorithms', 'machine-learning', 'deep-learning'],
    },
    {
      slug: 'cybersecurity',
      name: 'Cybersecurity',
      description: 'Protecting applications, networks, and infrastructure from threats.',
      sortOrder: 3,
      skills: ['linux', 'http-networking', 'web-security', 'network-security'],
    },
  ];

  const fieldIds = new Map<string, string>();
  for (const field of topFields) {
    const row = await prisma.technologyField.upsert({
      where: { slug: field.slug },
      update: { name: field.name, description: field.description, status: CatalogStatus.PUBLISHED, sortOrder: field.sortOrder },
      create: {
        slug: field.slug,
        name: field.name,
        description: field.description,
        status: CatalogStatus.PUBLISHED,
        sortOrder: field.sortOrder,
      },
    });
    fieldIds.set(row.slug, row.id);

    for (const skillSlug of field.skills) {
      const skillId = skillIds.get(skillSlug);
      if (!skillId) continue;
      await prisma.fieldSkill.upsert({
        where: { fieldId_skillId: { fieldId: row.id, skillId } },
        update: {},
        create: { fieldId: row.id, skillId, importance: SkillImportance.CORE },
      });
    }
  }

  // One-level subfields
  const subfields = [
    { slug: 'backend-engineering', name: 'Backend Engineering', parentSlug: 'software-engineering', sortOrder: 1 },
    { slug: 'frontend-engineering', name: 'Frontend Engineering', parentSlug: 'software-engineering', sortOrder: 2 },
    { slug: 'applied-ml', name: 'Applied ML', parentSlug: 'ai-machine-learning', sortOrder: 1 },
    { slug: 'application-security', name: 'Application Security', parentSlug: 'cybersecurity', sortOrder: 1 },
  ];

  for (const sub of subfields) {
    const parentId = fieldIds.get(sub.parentSlug);
    if (!parentId) continue;
    const row = await prisma.technologyField.upsert({
      where: { slug: sub.slug },
      update: { name: sub.name, parentId, status: CatalogStatus.PUBLISHED, sortOrder: sub.sortOrder },
      create: {
        slug: sub.slug,
        name: sub.name,
        parentId,
        status: CatalogStatus.PUBLISHED,
        sortOrder: sub.sortOrder,
      },
    });
    fieldIds.set(row.slug, row.id);
  }

  return fieldIds;
}

async function seedCareerRoles(fieldIds: Map<string, string>, skillIds: Map<string, string>) {
  const roles = [
    {
      slug: 'backend-software-engineer',
      title: 'Backend Software Engineer',
      description: 'Owns APIs, databases, background jobs, and distributed service reliability.',
      demandLevel: DemandLevel.VERY_HIGH,
      sortOrder: 1,
      primaryField: 'backend-engineering',
      fields: ['software-engineering', 'backend-engineering'],
      coreSkills: ['git', 'linux', 'http-networking', 'sql', 'typescript', 'system-design'],
      recommendedSkills: ['docker', 'data-structures-algorithms'],
    },
    {
      slug: 'machine-learning-engineer',
      title: 'Machine Learning Engineer',
      description: 'Trains, evaluates, and ships ML models into production workflows.',
      demandLevel: DemandLevel.HIGH,
      sortOrder: 2,
      primaryField: 'applied-ml',
      fields: ['ai-machine-learning', 'applied-ml'],
      coreSkills: ['python', 'machine-learning', 'sql', 'data-structures-algorithms'],
      recommendedSkills: ['deep-learning', 'docker'],
    },
    {
      slug: 'security-analyst',
      title: 'Cybersecurity Analyst',
      description: 'Monitors, assesses, and mitigates application and network vulnerabilities.',
      demandLevel: DemandLevel.HIGH,
      sortOrder: 3,
      primaryField: 'application-security',
      fields: ['cybersecurity', 'application-security'],
      coreSkills: ['linux', 'http-networking', 'web-security', 'network-security'],
      recommendedSkills: ['python', 'git'],
    },
  ];

  const roleIds = new Map<string, string>();
  for (const role of roles) {
    const row = await prisma.careerRole.upsert({
      where: { slug: role.slug },
      update: {
        title: role.title,
        description: role.description,
        demandLevel: role.demandLevel,
        status: CatalogStatus.PUBLISHED,
        sortOrder: role.sortOrder,
      },
      create: {
        slug: role.slug,
        title: role.title,
        description: role.description,
        demandLevel: role.demandLevel,
        status: CatalogStatus.PUBLISHED,
        sortOrder: role.sortOrder,
      },
    });
    roleIds.set(row.slug, row.id);

    for (const fSlug of role.fields) {
      const fieldId = fieldIds.get(fSlug);
      if (!fieldId) continue;
      await prisma.careerRoleField.upsert({
        where: { careerRoleId_fieldId: { careerRoleId: row.id, fieldId } },
        update: { isPrimary: fSlug === role.primaryField },
        create: { careerRoleId: row.id, fieldId, isPrimary: fSlug === role.primaryField },
      });
    }

    for (const sSlug of role.coreSkills) {
      const skillId = skillIds.get(sSlug);
      if (!skillId) continue;
      await prisma.careerRoleSkill.upsert({
        where: { careerRoleId_skillId: { careerRoleId: row.id, skillId } },
        update: { importance: SkillImportance.CORE },
        create: { careerRoleId: row.id, skillId, importance: SkillImportance.CORE },
      });
    }

    for (const sSlug of role.recommendedSkills) {
      const skillId = skillIds.get(sSlug);
      if (!skillId) continue;
      await prisma.careerRoleSkill.upsert({
        where: { careerRoleId_skillId: { careerRoleId: row.id, skillId } },
        update: { importance: SkillImportance.RECOMMENDED },
        create: { careerRoleId: row.id, skillId, importance: SkillImportance.RECOMMENDED },
      });
    }
  }

  return roleIds;
}

async function seedStarterRoadmap(
  adminId: string,
  fieldIds: Map<string, string>,
  roleIds: Map<string, string>,
  skillIds: Map<string, string>,
) {
  const now = new Date();
  const resHttpUrl = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview';
  const resSqlUrl = 'https://www.postgresql.org/docs/current/tutorial.html';

  const httpResource = await prisma.learningResource.upsert({
    where: { normalizedUrl: normalizeUrl(resHttpUrl) },
    update: {
      title: 'MDN: An Overview of HTTP',
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: now,
      verifiedById: adminId,
    },
    create: {
      title: 'MDN: An Overview of HTTP',
      url: resHttpUrl,
      normalizedUrl: normalizeUrl(resHttpUrl),
      description: 'Core HTTP concepts: requests, responses, headers, status codes, and proxies.',
      provider: 'MDN Web Docs',
      type: ResourceType.DOCUMENTATION,
      difficulty: DifficultyLevel.BEGINNER,
      costType: ResourceCost.FREE,
      estimatedMinutes: 45,
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: now,
      verifiedById: adminId,
      createdById: adminId,
      status: CatalogStatus.PUBLISHED,
    },
  });

  const sqlResource = await prisma.learningResource.upsert({
    where: { normalizedUrl: normalizeUrl(resSqlUrl) },
    update: {
      title: 'PostgreSQL Official Tutorial',
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: now,
      verifiedById: adminId,
    },
    create: {
      title: 'PostgreSQL Official Tutorial',
      url: resSqlUrl,
      normalizedUrl: normalizeUrl(resSqlUrl),
      description: 'Hands-on introduction to relational tables, queries, joins, and transactions.',
      provider: 'PostgreSQL Global Development Group',
      type: ResourceType.DOCUMENTATION,
      difficulty: DifficultyLevel.BEGINNER,
      costType: ResourceCost.FREE,
      estimatedMinutes: 90,
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: now,
      verifiedById: adminId,
      createdById: adminId,
      status: CatalogStatus.PUBLISHED,
    },
  });

  // Link resources to fields & skills
  const seFieldId = fieldIds.get('software-engineering');
  const httpSkillId = skillIds.get('http-networking');
  const sqlSkillId = skillIds.get('sql');
  const gitSkillId = skillIds.get('git');

  if (seFieldId) {
    await prisma.resourceField.upsert({
      where: { resourceId_fieldId: { resourceId: httpResource.id, fieldId: seFieldId } },
      update: {},
      create: { resourceId: httpResource.id, fieldId: seFieldId },
    });
    await prisma.resourceField.upsert({
      where: { resourceId_fieldId: { resourceId: sqlResource.id, fieldId: seFieldId } },
      update: {},
      create: { resourceId: sqlResource.id, fieldId: seFieldId },
    });
  }
  if (httpSkillId) {
    await prisma.resourceSkill.upsert({
      where: { resourceId_skillId: { resourceId: httpResource.id, skillId: httpSkillId } },
      update: {},
      create: { resourceId: httpResource.id, skillId: httpSkillId },
    });
  }
  if (sqlSkillId) {
    await prisma.resourceSkill.upsert({
      where: { resourceId_skillId: { resourceId: sqlResource.id, skillId: sqlSkillId } },
      update: {},
      create: { resourceId: sqlResource.id, skillId: sqlSkillId },
    });
  }

  // Published starter roadmap skeleton
  const roadmap = await prisma.roadmap.upsert({
    where: { slug: 'backend-engineering-foundations' },
    update: {
      title: 'Backend Engineering Foundations',
      description: 'Starter R1 roadmap covering web fundamentals, Git, and relational databases.',
      fieldId: fieldIds.get('backend-engineering') ?? seFieldId ?? null,
      careerRoleId: roleIds.get('backend-software-engineer') ?? null,
      difficulty: DifficultyLevel.BEGINNER,
      estimatedHours: 24,
      status: RoadmapStatus.PUBLISHED,
    },
    create: {
      slug: 'backend-engineering-foundations',
      title: 'Backend Engineering Foundations',
      description: 'Starter R1 roadmap covering web fundamentals, Git, and relational databases.',
      fieldId: fieldIds.get('backend-engineering') ?? seFieldId ?? null,
      careerRoleId: roleIds.get('backend-software-engineer') ?? null,
      difficulty: DifficultyLevel.BEGINNER,
      estimatedHours: 24,
      status: RoadmapStatus.PUBLISHED,
      createdById: adminId,
    },
  });

  const version = await prisma.roadmapVersion.upsert({
    where: { roadmapId_versionNumber: { roadmapId: roadmap.id, versionNumber: 1 } },
    update: {
      status: RoadmapStatus.PUBLISHED,
      publishedAt: now,
      changelog: 'Initial R1 published skeleton.',
    },
    create: {
      roadmapId: roadmap.id,
      versionNumber: 1,
      status: RoadmapStatus.PUBLISHED,
      publishedAt: now,
      changelog: 'Initial R1 published skeleton.',
      createdById: adminId,
    },
  });

  const stage1 = await prisma.stage.upsert({
    where: { roadmapVersionId_key: { roadmapVersionId: version.id, key: 'web-and-git-basics' } },
    update: { position: 1, title: 'Web & Git Basics', estimatedHours: 10 },
    create: {
      roadmapVersionId: version.id,
      key: 'web-and-git-basics',
      position: 1,
      title: 'Web & Git Basics',
      description: 'Understand how HTTP works and manage code cleanly with Git.',
      estimatedHours: 10,
    },
  });

  const stage2 = await prisma.stage.upsert({
    where: { roadmapVersionId_key: { roadmapVersionId: version.id, key: 'relational-databases' } },
    update: { position: 2, title: 'Relational Databases', estimatedHours: 14 },
    create: {
      roadmapVersionId: version.id,
      key: 'relational-databases',
      position: 2,
      title: 'Relational Databases',
      description: 'Model data, write SQL queries, and understand indexes and transactions.',
      estimatedHours: 14,
    },
  });

  // Prerequisite: Stage 2 depends on Stage 1
  await prisma.stagePrerequisite.upsert({
    where: { stageId_prerequisiteStageId: { stageId: stage2.id, prerequisiteStageId: stage1.id } },
    update: {},
    create: { stageId: stage2.id, prerequisiteStageId: stage1.id },
  });

  // Stage skills
  for (const [stageId, sId] of [
    [stage1.id, httpSkillId],
    [stage1.id, gitSkillId],
    [stage2.id, sqlSkillId],
  ] as const) {
    if (!sId) continue;
    await prisma.stageSkill.upsert({
      where: { stageId_skillId: { stageId, skillId: sId } },
      update: {},
      create: { stageId, skillId: sId },
    });
  }

  // Stage 1 activities (RESOURCE + EXTERNAL_TASK)
  await prisma.stageActivity.upsert({
    where: { stageId_key: { stageId: stage1.id, key: 'web-and-git-basics.read-http' } },
    update: {
      position: 1,
      title: 'Read HTTP Overview',
      type: ActivityType.RESOURCE,
      isRequired: true,
      estimatedMinutes: 45,
      resourceId: httpResource.id,
      externalUrl: null,
    },
    create: {
      stageId: stage1.id,
      key: 'web-and-git-basics.read-http',
      position: 1,
      title: 'Read HTTP Overview',
      type: ActivityType.RESOURCE,
      isRequired: true,
      estimatedMinutes: 45,
      resourceId: httpResource.id,
    },
  });

  await prisma.stageActivity.upsert({
    where: { stageId_key: { stageId: stage1.id, key: 'web-and-git-basics.practice-git' } },
    update: {
      position: 2,
      title: 'Complete Interactive Git Branching Exercise',
      type: ActivityType.EXTERNAL_TASK,
      isRequired: true,
      estimatedMinutes: 60,
      resourceId: null,
      externalUrl: 'https://learngitbranching.js.org',
      instructions: 'Finish the Main Introduction Sequence (levels 1–4).',
    },
    create: {
      stageId: stage1.id,
      key: 'web-and-git-basics.practice-git',
      position: 2,
      title: 'Complete Interactive Git Branching Exercise',
      type: ActivityType.EXTERNAL_TASK,
      isRequired: true,
      estimatedMinutes: 60,
      externalUrl: 'https://learngitbranching.js.org',
      instructions: 'Finish the Main Introduction Sequence (levels 1–4).',
    },
  });

  // Stage 2 activities (RESOURCE + MILESTONE_CHECK)
  await prisma.stageActivity.upsert({
    where: { stageId_key: { stageId: stage2.id, key: 'relational-databases.pg-tutorial' } },
    update: {
      position: 1,
      title: 'Walk Through the PostgreSQL Tutorial',
      type: ActivityType.RESOURCE,
      isRequired: true,
      estimatedMinutes: 90,
      resourceId: sqlResource.id,
      externalUrl: null,
    },
    create: {
      stageId: stage2.id,
      key: 'relational-databases.pg-tutorial',
      position: 1,
      title: 'Walk Through the PostgreSQL Tutorial',
      type: ActivityType.RESOURCE,
      isRequired: true,
      estimatedMinutes: 90,
      resourceId: sqlResource.id,
    },
  });

  await prisma.stageActivity.upsert({
    where: { stageId_key: { stageId: stage2.id, key: 'relational-databases.schema-check' } },
    update: {
      position: 2,
      title: 'Design a Normalized 3-Table Schema',
      type: ActivityType.MILESTONE_CHECK,
      isRequired: false,
      estimatedMinutes: 45,
      resourceId: null,
      externalUrl: null,
      instructions: 'Confirm you can model a 1:N and M:N relationship with proper PKs, FKs, and indexes.',
    },
    create: {
      stageId: stage2.id,
      key: 'relational-databases.schema-check',
      position: 2,
      title: 'Design a Normalized 3-Table Schema',
      type: ActivityType.MILESTONE_CHECK,
      isRequired: false,
      estimatedMinutes: 45,
      instructions: 'Confirm you can model a 1:N and M:N relationship with proper PKs, FKs, and indexes.',
    },
  });

  // Also keep a minimal DRAFT roadmap skeleton for admin testing
  const draftRoadmap = await prisma.roadmap.upsert({
    where: { slug: 'ai-ml-starter-draft' },
    update: {
      title: 'AI & Machine Learning Starter (Draft)',
      fieldId: fieldIds.get('ai-machine-learning') ?? null,
      careerRoleId: roleIds.get('machine-learning-engineer') ?? null,
      status: RoadmapStatus.DRAFT,
    },
    create: {
      slug: 'ai-ml-starter-draft',
      title: 'AI & Machine Learning Starter (Draft)',
      description: 'Draft roadmap skeleton reserved for R1 content authoring.',
      fieldId: fieldIds.get('ai-machine-learning') ?? null,
      careerRoleId: roleIds.get('machine-learning-engineer') ?? null,
      difficulty: DifficultyLevel.BEGINNER,
      status: RoadmapStatus.DRAFT,
      createdById: adminId,
    },
  });

  await prisma.roadmapVersion.upsert({
    where: { roadmapId_versionNumber: { roadmapId: draftRoadmap.id, versionNumber: 1 } },
    update: { status: RoadmapStatus.DRAFT },
    create: {
      roadmapId: draftRoadmap.id,
      versionNumber: 1,
      status: RoadmapStatus.DRAFT,
      changelog: 'Initial draft skeleton.',
      createdById: adminId,
    },
  });
}

async function main() {
  const admin = await seedSystemAdmin();
  await seedUniversities();
  const skillIds = await seedSkills();
  const fieldIds = await seedFields(skillIds);
  const roleIds = await seedCareerRoles(fieldIds, skillIds);
  await seedStarterRoadmap(admin.id, fieldIds, roleIds, skillIds);

  console.log('[seed] Completed successfully.');
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
