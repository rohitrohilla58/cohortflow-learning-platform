# CohortFlow

**Learn together. Build together. Grow together.**

CohortFlow is a cohort-based Learning Management System. A course is the learning programme; a cohort is a scheduled batch with its own instructor, dates, capacity and learners. The product brings course content, enrolment, live-session scheduling, assignments, quizzes, cohort discussions, notifications and course-completion certificates into one workspace.

> Status: active portfolio implementation. The latest GitHub Actions checkout/install, Prisma schema validation, lint, typecheck, automated tests and production build passed (run 52723633109). Full manual browser journeys and deployment are still outstanding.

## Product roles

- **Student:** discover courses, enrol in cohorts, learn through modules/lessons, attend sessions, submit assignments, attempt quizzes, discuss with peers, track progress and earn certificates.
- **Instructor:** create courses and cohorts, schedule live sessions, create assignments/quizzes, review submissions and grade learners.
- **Mentor:** guide learners, help with discussions and review assigned work.
- **Administrator:** manage users, course approvals, support, reports and analytics.
- **Super Admin:** manage sensitive roles/settings and inspect audit logs.

Role and ownership checks are enforced in the API. Hiding a link in the frontend is not treated as authorisation.

## Implemented product areas

- Public landing, dynamic course catalogue/detail, instructor directory and public informational/legal pages.
- Authentication endpoints for registration, login, logout, refresh, email verification and password reset; Argon2id password hashing, HTTP-only session cookies and CSRF checks.
- Instructor course creation with module/lesson curriculum builder and administrator approval workflow.
- Cohort creation, discovery, enrolment and simulated payment outcomes.
- Student enrolled-course list, protected lesson workspace and lesson progress tracking.
- Live-session scheduling, membership-gated meeting links and attendance.
- Assignment creation, text/URL submissions, submission versions, grading and feedback.
- Single/multiple-choice quiz API with server-side scoring and learner/instructor screens.
- Cohort-only community posts, comments, reactions, follows, accepted answers and moderation reports.
- In-app notifications, read status and preferences; development email previews print to console.
- Course completion checks and certificate PDF generation/public verification.
- Admin analytics, user status management, course review, audit log and support ticket workflows.

## Technology stack

- Monorepo: pnpm workspaces, TypeScript
- Frontend: Next.js App Router, React, Tailwind CSS
- Backend: Node.js, Express 5, REST APIs
- Database: PostgreSQL 17, Prisma ORM 7
- Validation: Zod
- Security: Argon2id, HTTP-only cookies, CSRF checks, Helmet, role/ownership middleware
- PDF: pdf-lib
- Testing/tooling: Vitest, Biome, Playwright configuration, GitHub Actions
- Local infrastructure: Docker Compose

See docs/TECH_STACK.md for official documentation links and compatibility notes.

## Architecture

~~~mermaid
flowchart TD
  Browser[Student / Instructor / Mentor / Admin]
  Web[Next.js + React + TypeScript]
  API[Express REST API /api/v1]
  Middleware[Security + Auth + RBAC + CSRF]
  Domain[Modular domain routes/services]
  DB[(PostgreSQL)]
  PDF[pdf-lib]
  Browser --> Web
  Web --> API
  API --> Middleware
  Middleware --> Domain
  Domain --> DB
  Domain --> PDF
~~~

The application is a **modular monolith**. The frontend communicates with the Express API using JSON over HTTP. PostgreSQL is the source of truth. External Meet/Zoom links are used for live video; the app does not transport video.

## Database / ER overview

~~~mermaid
erDiagram
  USER ||--o{ ENROLMENT : joins
  COURSE ||--o{ COURSE_MODULE : contains
  COURSE_MODULE ||--o{ LESSON : contains
  COURSE ||--o{ COHORT : schedules
  USER ||--o{ COHORT : instructs
  COHORT ||--o{ ENROLMENT : has
  USER ||--o{ LESSON_PROGRESS : tracks
  LESSON ||--o{ LESSON_PROGRESS : progress
  COHORT ||--o{ LIVE_SESSION : schedules
  LIVE_SESSION ||--o{ ATTENDANCE : records
  COHORT ||--o{ ASSIGNMENT : assigns
  ASSIGNMENT ||--o{ SUBMISSION : receives
  SUBMISSION ||--o{ SUBMISSION_VERSION : versions
  COHORT ||--o{ QUIZ : assesses
  QUIZ ||--o{ QUESTION : contains
  QUESTION ||--o{ OPTION : offers
  QUIZ ||--o{ QUIZ_ATTEMPT : attempts
  COHORT ||--o{ POST : discusses
  POST ||--o{ COMMENT : replies
  POST ||--o{ REACTION : reacts
  POST ||--o{ REPORT : moderates
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ CERTIFICATE : earns
  COHORT ||--o{ CERTIFICATE : completes
  USER ||--o{ SUPPORT_TICKET : requests
  USER ||--o{ AUDIT_LOG : acts
~~~

Full relational schema: apps/api/prisma/schema.prisma.

## Repository layout

- apps/web — Next.js frontend
- apps/api — Express API, Prisma schema and seed script
- packages/shared — shared TypeScript contracts
- docs/PLAN.md — product and engineering plan
- docs/DECISIONS.md — assumptions and architecture decisions
- docs/PROGRESS.md — implementation and verification ledger
- docs/API.md — human-maintained route index
- docs/openapi.yaml — OpenAPI 3.1 contract subset, served at /api/openapi.yaml
- docs/INTERVIEW_GUIDE.md — beginner-friendly architecture walkthrough and interview questions
- docs/TECH_STACK.md — official documentation and compatibility notes

## Local development

### Prerequisites

- Node.js 24 LTS
- pnpm 10
- Docker Desktop or Docker Engine with Compose
- Git

### Setup

~~~bash
git clone https://github.com/rohitrohilla58/cohortflow-learning-platform.git
cd cohortflow-learning-platform
cp .env.example .env
pnpm install
docker compose up -d postgres
pnpm db:generate
pnpm --filter @cohortflow/api exec prisma db push
pnpm db:seed
pnpm dev
~~~

- Web app: http://localhost:3000
- API health: http://localhost:4000/health
- API base: http://localhost:4000/api/v1
- OpenAPI YAML: http://localhost:4000/api/openapi.yaml

Set NEXT_PUBLIC_API_URL=http://localhost:4000 and WEB_URL=http://localhost:3000 in the local environment. Use unique local secrets for COOKIE_SECRET and CSRF_SECRET.

### Environment variables

| Variable | Purpose |
|---|---|
| NODE_ENV | development or production |
| WEB_URL | allowed frontend origin |
| NEXT_PUBLIC_API_URL | frontend API base URL |
| API_URL | server-side API base, where needed |
| PORT | Express API port |
| DATABASE_URL | PostgreSQL connection string |
| COOKIE_SECRET | session cookie signing secret |
| CSRF_SECRET | CSRF secret |
| EMAIL_FROM | local sender identity |
| STORAGE_DIR | future local upload directory; upload pipeline is incomplete |

Never commit .env or real credentials.

## Local demo accounts

The seed script creates these fictional local-only accounts: admin@cohortflow.local (Administrator), superadmin@cohortflow.local (Super Admin), instructor@cohortflow.local (Instructor) and student@cohortflow.local (Student). The local seed password for all four is CohortFlow-Demo-2026!. Never reuse these credentials in production or expose them on a public deployment.

## Useful commands

~~~bash
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm db:generate
pnpm db:seed
pnpm test:e2e
~~~

For local schema iteration, use pnpm --filter @cohortflow/api exec prisma db push. For production, use reviewed migrations and pnpm db:deploy; do not use db push against a production database.

## Testing and CI

GitHub Actions validates the Prisma schema, generates the client, applies the schema to a temporary PostgreSQL 17 service, then runs lint, TypeScript checks, Vitest and production builds. The latest inspected run (52723872935) completed successfully with all these steps green, including Playwright Chromium installation and browser smoke tests.

Test coverage currently includes:
- Vitest unit/domain tests for enrolment eligibility and quiz scoring.
- Supertest API integration tests for the health endpoint and consistent JSON 404 handling.
- Playwright browser smoke tests for the registration and login pages. Install Chromium once with `pnpm --filter @cohortflow/web exec playwright install chromium`, then run `pnpm test:e2e`.

Remaining verification and release work:
- A pnpm lockfile still needs to be generated and committed.
- Playwright smoke tests run in GitHub Actions and pass for the registration and login pages. Full multi-role browser journeys still need execution against a fresh clone and seeded database.
- Private file upload/object storage, production email delivery and shared multi-instance rate limiting remain incomplete.
- No public deployment or real screenshots have been produced.

## Deployment

The project is **not deployed**. No hosting account or deployment credentials were connected.

Suggested free-tier deployment sequence:
1. Provision managed PostgreSQL and set DATABASE_URL.
2. Deploy the Express API to a Node-compatible host and configure WEB_URL, cookie secrets, email and storage.
3. Deploy the Next.js app to Vercel or another compatible host and set NEXT_PUBLIC_API_URL.
4. Configure HTTPS, CORS, secure cookies, database migrations, backups and health checks.
5. Run smoke tests for registration, enrolment, learning, grading, certificate issuance and public verification.

## Screenshots

Screenshots are intentionally not fabricated. Capture them from the running application after the first verified local build and add them under docs/screenshots/.

## License

No open-source license has been selected yet. All rights remain with the repository owner unless a license is added.
