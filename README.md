# CohortFlow

CohortFlow is a cohort-based learning management platform that I built to bring course content, enrolment, assignments, quizzes and learner progress into one place.

A course contains the learning material, while a cohort represents a scheduled batch with its own instructor, dates and enrolled students.

## What it does

- Student, Instructor, Mentor, Administrator and Super Admin roles.
- User registration, login, email verification and password reset flows.
- Course creation, curriculum management and admin course approval.
- Cohort creation, course discovery and student enrolment.
- Lesson access and progress tracking.
- Live-session scheduling and attendance tracking using external meeting links.
- Assignments, submissions, grading and feedback.
- Quizzes with server-side scoring.
- Cohort discussions, comments and moderation.
- In-app notifications.
- Course completion and PDF certificates with public verification.
- Admin tools for users, courses, support tickets and audit logs.

Role and access checks are handled by the API, not just by hiding frontend pages or buttons.

## Tech stack

| Area | Tools |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL, Prisma |
| Validation | Zod |
| Authentication | Argon2id, HTTP-only cookies, CSRF protection |
| Testing | Vitest, Supertest, Playwright |
| Tooling | pnpm, Biome, Docker Compose, GitHub Actions |

The project is organised as a pnpm monorepo:

- `apps/web` — Next.js frontend
- `apps/api` — Express API, Prisma schema and seed data
- `packages/shared` — shared TypeScript code
- `docs` — project notes and API documentation

## Run locally

### Requirements

- Node.js 24 or later
- pnpm 10
- Docker with Docker Compose

### Setup

```bash
git clone https://github.com/rohitrohilla58/cohortflow-learning-platform.git
cd cohortflow-learning-platform

cp .env.example .env
pnpm install

docker compose up -d postgres
pnpm db:generate
pnpm --filter @cohortflow/api exec prisma db push
pnpm db:seed
pnpm dev
```

The web app runs at [http://localhost:3000](http://localhost:3000). The API health endpoint is [http://localhost:4000/health](http://localhost:4000/health).

The example environment file contains local development values. Replace the cookie and CSRF secrets with your own random values before running the app. Do not use the example secrets in a deployed environment.

### Seed accounts

The seed script creates fictional accounts for local testing:

| Role | Email |
|---|---|
| Administrator | admin@cohortflow.local |
| Super Admin | superadmin@cohortflow.local |
| Instructor | instructor@cohortflow.local |
| Student | student@cohortflow.local |

The local seed password is `CohortFlow-Demo-2026!` for these accounts. These credentials are for local development only.

## Checks and tests

Run the main checks from the repository root:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

The test suite includes domain tests, API checks for the health and 404 responses, and browser smoke tests for the login and registration pages. GitHub Actions runs the schema checks, lint, typecheck, tests, build and Playwright browser smoke tests. The latest inspected workflow run, [#171](https://github.com/rohitrohilla58/cohortflow-learning-platform/actions/runs/52724188836), passed.

## Current limitations

This is still a work in progress. A few things are not complete:

- Assignment submissions currently support text and external URLs; private file uploads and storage are not implemented.
- Email verification and password-reset emails use development console previews. A production email provider is not configured.
- Payments are simulated; the app does not process real payments.
- Live classes use external meeting links. Video calling is not built into the platform.
- Rate limiting currently uses a process-local store.
- Full end-to-end testing of all five roles and the complete learning journey is still pending.
- The project has not been deployed publicly.

## More project details

- [Implementation plan](docs/PLAN.md)
- [Architecture decisions](docs/DECISIONS.md)
- [Progress and verification notes](docs/PROGRESS.md)
- [API overview](docs/API.md)
- [OpenAPI specification](docs/openapi.yaml)
- [Technology references](docs/TECH_STACK.md)
- [Interview guide](docs/INTERVIEW_GUIDE.md)
