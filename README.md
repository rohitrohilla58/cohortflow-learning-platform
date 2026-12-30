# CohortFlow

CohortFlow is a cohort-based learning management system that I developed as a full-stack project. I wanted to build something closer to how a real training platform works, rather than a basic course-listing website.

The main idea is to separate a **course** from a **cohort**. A course holds the curriculum and learning material. A cohort is a scheduled batch of that course, with its own dates, instructor, capacity and enrolled students.

## Features

The application has five roles: Student, Instructor, Mentor, Administrator and Super Admin. Access is checked by the API, including role and resource-level permissions.

### Accounts and access
- Student registration and login
- Email verification and password-reset token flows
- Argon2id password hashing
- HTTP-only session cookies and CSRF protection
- Server-side role and access checks

### Courses and cohorts
- Course creation and curriculum management
- Course review and approval by an administrator
- Cohort creation and course discovery
- Student enrolment with duplicate-enrolment, capacity and deadline checks
- Simulated payment outcomes for the enrolment flow

### Learning and assessment
- Enrolled-course dashboard
- Protected lesson access and lesson progress tracking
- Live-session scheduling, meeting links and attendance records
- Assignments, text/URL submissions, grading and feedback
- Quizzes with server-side scoring and attempt history
- Cohort discussions, comments and moderation

### Platform administration
- In-app notifications
- Course completion tracking and PDF certificates
- Public certificate verification
- User and course administration
- Support tickets, moderation reports and audit records

## Technology

| Part | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL, Prisma |
| Validation | Zod |
| Authentication | Argon2id, HTTP-only cookies, CSRF protection |
| Tests | Vitest, Supertest, Playwright |
| Development tools | pnpm, Biome, Docker Compose, GitHub Actions |

I organised the code as a pnpm workspace:

- `apps/web` — Next.js application
- `apps/api` — Express API, Prisma schema and seed script
- `packages/shared` — shared TypeScript code
- `docs` — architecture notes, API documentation and project decisions

## Run the project locally

### Requirements

- Node.js 24 or later
- pnpm 10
- Docker with Docker Compose

### Installation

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

The frontend is available at [http://localhost:3000](http://localhost:3000). The API health check is [http://localhost:4000/health](http://localhost:4000/health).

The values in `.env.example` are for local development. Replace the cookie and CSRF secrets with your own random values before using the application in any shared environment.

### Demo accounts

The seed script creates fictional accounts for local testing.

| Role | Email |
|---|---|
| Administrator | `admin@cohortflow.local` |
| Super Admin | `superadmin@cohortflow.local` |
| Instructor | `instructor@cohortflow.local` |
| Student | `student@cohortflow.local` |

The seed password for these accounts is `CohortFlow-Demo-2026!`. These accounts and credentials are only intended for local development.

## Run checks

From the repository root:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

The current automated tests cover selected domain logic, the API health and not-found responses, and browser smoke checks for the login and registration pages.

The GitHub Actions quality workflow completed successfully on the latest documentation commit. It ran Prisma schema validation and client generation, applied the schema for integration checks, and completed linting, typechecking, Vitest, the production build and Playwright browser smoke tests.

[View the latest successful GitHub Actions run](https://github.com/rohitrohilla58/cohortflow-learning-platform/actions/runs/52724188836).

## What is not finished yet

I have not treated this as production-ready. The following work remains:

- Assignment submissions currently accept text and external URLs. Private file uploads and secure file storage are not implemented.
- Verification and password-reset emails are shown as development console previews. A production email provider is not configured.
- The payment flow is simulated; no real payment gateway is connected.
- Live sessions use external meeting links. There is no built-in video conferencing.
- Rate limiting uses a process-local store. A shared store is needed before running multiple API instances.
- The browser tests do not yet cover the complete journey across all five roles, from registration and enrolment through learning, grading and certificate verification.
- A pnpm lockfile still needs to be generated and committed.
- The application has not been deployed publicly.

## Project documentation

- [Implementation plan](docs/PLAN.md)
- [Architecture decisions](docs/DECISIONS.md)
- [Progress and verification notes](docs/PROGRESS.md)
- [API overview](docs/API.md)
- [OpenAPI specification](docs/openapi.yaml)
- [Technology references](docs/TECH_STACK.md)
- [Interview guide](docs/INTERVIEW_GUIDE.md)
