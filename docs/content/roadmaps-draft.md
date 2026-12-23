# Pathly R1 Roadmap Draft — Backend Engineering Foundations

- **Roadmap slug:** `backend-engineering-foundations`
- **Technology field:** `software-engineering` → `backend-engineering` (one-level subfield)
- **Target career role:** `backend-software-engineer`
- **Difficulty:** `BEGINNER`
- **Estimated total hours:** ~58 hours (required activities only: ~48 hours; optional: ~10 hours)
- **Status:** Draft content expansion of the seeded `backend-engineering-foundations` v1 skeleton (`packages/database/prisma/seed.ts`)
- **Progress rule (SRS v2.0 §5.2):** Completion percentage is `floor((completedRequired / totalRequired) * 100)`. Optional activities are excluded from stage/roadmap completion.

---

## Prerequisite Graph (DAG)

```text
Stage 1: web-and-git-basics
   ├──► Stage 2: linux-and-cli-fundamentals
   │        └──► Stage 4: api-design-and-backend-services
   └──► Stage 3: relational-databases
            └──► Stage 4: api-design-and-backend-services
                     └──► Stage 5: testing-security-and-deployment
```

*(Note: Seeded v1 currently contains Stages 1 and 3 as `web-and-git-basics` and `relational-databases`; Stages 2, 4, and 5 are queued for M2 content seeding.)*

---

## Stages & Activities

### Stage 1 — Web & Git Basics (`web-and-git-basics`)
- **Position:** `1` · **Prerequisites:** None · **Estimated hours:** `10`
- **Skills:** `http-networking`, `git`

| Activity Key | Title | Type | Required | Est. Min | Resource Ref |
|---|---|---|---|---|---|
| `web-and-git-basics.read-http` | Read MDN Overview of HTTP | `RESOURCE` | Yes | 45 | R1 |
| `web-and-git-basics.http-methods-status` | Study HTTP methods & status codes | `RESOURCE` | Yes | 45 | R2 |
| `web-and-git-basics.pro-git-basics` | Read Pro Git Ch. 1–3 (Basics & Branching) | `RESOURCE` | Yes | 120 | R3 |
| `web-and-git-basics.practice-git` | Complete Learn Git Branching (Main Intro 1–4) | `EXTERNAL_TASK` | Yes | 60 | R4 |
| `web-and-git-basics.git-rebase-bonus` | Optional: Read Pro Git Ch. 3.6 (Rebasing) | `RESOURCE` | No | 45 | R3 |

---

### Stage 2 — Linux & CLI Fundamentals (`linux-and-cli-fundamentals`)
- **Position:** `2` · **Prerequisites:** `web-and-git-basics` · **Estimated hours:** `8`
- **Skills:** `linux`

| Activity Key | Title | Type | Required | Est. Min | Resource Ref |
|---|---|---|---|---|---|
| `linux-and-cli-fundamentals.missing-semester-shell` | Complete Shell Tools & Scripting lecture | `RESOURCE` | Yes | 90 | R5 |
| `linux-and-cli-fundamentals.linux-journey-basics` | Work through Linux Journey Getting Started | `RESOURCE` | Yes | 120 | R6 |
| `linux-and-cli-fundamentals.shell-check` | Milestone: Automate a small log-filter script | `MILESTONE_CHECK` | Yes | 60 | — |
| `linux-and-cli-fundamentals.gnu-bash-ref` | Optional: Bookmark GNU Bash Reference Manual | `RESOURCE` | No | 60 | R7 |

---

### Stage 3 — Relational Databases (`relational-databases`)
- **Position:** `3` · **Prerequisites:** `web-and-git-basics` · **Estimated hours:** `14`
- **Skills:** `sql`

| Activity Key | Title | Type | Required | Est. Min | Resource Ref |
|---|---|---|---|---|---|
| `relational-databases.pg-tutorial` | Walk through the PostgreSQL Official Tutorial | `RESOURCE` | Yes | 90 | R8 |
| `relational-databases.sqlbolt-lessons` | Finish SQLBolt interactive SQL lessons (1–12) | `EXTERNAL_TASK` | Yes | 120 | R9 |
| `relational-databases.schema-check` | Milestone: Design a normalized 3-table schema | `MILESTONE_CHECK` | No | 45 | — |

---

### Stage 4 — API Design & Backend Services (`api-design-and-backend-services`)
- **Position:** `4` · **Prerequisites:** `linux-and-cli-fundamentals`, `relational-databases` · **Estimated hours:** `14`
- **Skills:** `typescript`, `http-networking`, `sql`, `system-design`

| Activity Key | Title | Type | Required | Est. Min | Resource Ref |
|---|---|---|---|---|---|
| `api-design-and-backend-services.ts-handbook` | Read TypeScript Handbook (Everyday Types & Narrowing) | `RESOURCE` | Yes | 120 | R10 |
| `api-design-and-backend-services.node-guides` | Read Node.js Getting Started & HTTP guides | `RESOURCE` | Yes | 90 | R11 |
| `api-design-and-backend-services.nestjs-overview` | Study NestJS First Steps & Architecture | `RESOURCE` | Yes | 90 | R12 |
| `api-design-and-backend-services.build-crud-api` | Milestone: Build a validated REST endpoint with error envelope | `MILESTONE_CHECK` | Yes | 180 | — |

---

### Stage 5 — Security, Containers & Deployment Basics (`testing-security-and-deployment`)
- **Position:** `5` · **Prerequisites:** `api-design-and-backend-services` · **Estimated hours:** `12`
- **Skills:** `docker`, `web-security`, `system-design`

| Activity Key | Title | Type | Required | Est. Min | Resource Ref |
|---|---|---|---|---|---|
| `testing-security-and-deployment.owasp-top-ten` | Review OWASP Top 10 web risks | `RESOURCE` | Yes | 90 | R13 |
| `testing-security-and-deployment.docker-get-started` | Complete Docker Get Started guide | `RESOURCE` | Yes | 120 | R14 |
| `testing-security-and-deployment.compose-health-check` | Optional: Add healthchecks to a local Compose stack | `MILESTONE_CHECK` | No | 60 | — |
| `testing-security-and-deployment.owasp-cheatsheets` | Optional: Read OWASP Session Management Cheat Sheet | `RESOURCE` | No | 60 | R15 |

---

## Non-Paywalled Learning Resource Catalog (15 Resources)

> **Verification note:** All URLs below point to official, free, non-paywalled documentation or interactive learning sites. Before promoting drafts to `PUBLISHED` / `VERIFIED` in M2, verify live HTTP `200` status and record `verifiedAt` / `verifiedById` in `learning_resources`.

| Ref | Title | Canonical URL | Type | Cost | Stage(s) |
|---|---|---|---|---|---|
| R1 | MDN: An Overview of HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview | `DOCUMENTATION` | `FREE` | Stage 1 |
| R2 | MDN: HTTP Request Methods & Status Codes | https://developer.mozilla.org/en-US/docs/Web/HTTP/Status | `DOCUMENTATION` | `FREE` | Stage 1 |
| R3 | Pro Git Book (2nd Edition) | https://git-scm.com/book/en/v2 | `BOOK` | `FREE` | Stage 1 |
| R4 | Learn Git Branching | https://learngitbranching.js.org | `TOOL` | `FREE` | Stage 1 |
| R5 | MIT Missing Semester: Course Overview & Shell Tools | https://missing.csail.mit.edu | `COURSE` | `FREE` | Stage 2 |
| R6 | Linux Journey | https://linuxjourney.com | `COURSE` | `FREE` | Stage 2 |
| R7 | GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | `DOCUMENTATION` | `FREE` | Stage 2 |
| R8 | PostgreSQL Official Tutorial | https://www.postgresql.org/docs/current/tutorial.html | `DOCUMENTATION` | `FREE` | Stage 3 |
| R9 | SQLBolt: Interactive SQL Tutorial | https://sqlbolt.com | `COURSE` | `FREE` | Stage 3 |
| R10 | TypeScript Handbook | https://www.typescriptlang.org/docs/handbook/intro.html | `DOCUMENTATION` | `FREE` | Stage 4 |
| R11 | Node.js Learn Documentation | https://nodejs.org/en/learn/getting-started/introduction-to-nodejs | `DOCUMENTATION` | `FREE` | Stage 4 |
| R12 | NestJS Documentation: First Steps | https://docs.nestjs.com/first-steps | `DOCUMENTATION` | `FREE` | Stage 4 |
| R13 | OWASP Top Ten | https://owasp.org/www-project-top-ten | `DOCUMENTATION` | `FREE` | Stage 5 |
| R14 | Docker Get Started Guide | https://docs.docker.com/get-started | `DOCUMENTATION` | `FREE` | Stage 5 |
| R15 | OWASP Session Management Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html | `DOCUMENTATION` | `FREE` | Stage 5 |
