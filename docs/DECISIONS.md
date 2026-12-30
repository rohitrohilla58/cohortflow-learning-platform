# CohortFlow — Architecture Decisions

**Product:** CohortFlow — “Learn together. Build together. Grow together.”  
**Status:** Initial architecture baseline  
**Last reviewed:** 2026-12-30

## Product and delivery assumptions

1. CohortFlow is a cohort-based LMS, not merely a video catalogue. A **course** is the reusable programme; a **cohort** is a scheduled run of that programme with its own dates, capacity, instructor/staff and enrolled learners.
2. The first release is a portfolio-grade, local-first product using fictional seed data only. No real money is collected; payments are simulated and clearly labelled.
3. Live video is provided by external meeting URLs (Meet/Zoom); CohortFlow stores scheduling, access and attendance metadata rather than implementing video transport.
4. The platform is a modular monolith in a TypeScript monorepo. Microservices are explicitly out of scope.
5. The five roles are Student, Instructor, Mentor, Administrator and Super Admin. Authorisation is enforced in API services/middleware, including resource ownership checks; hiding UI controls is not security.
6. Public registration creates Student accounts. Instructor and privileged roles are provisioned/approved by an administrator. Seed accounts are local-only.
7. Email is console-delivered in development. Verification and reset tokens are expiring, single-use and stored as hashes.
8. File upload is restricted by size and allowlisted MIME/extension, with private storage and authorised download endpoints. Local development uses a local storage adapter; production storage is configurable.
9. PostgreSQL is the source of truth. Capacity-sensitive enrolment uses transactions and database constraints to prevent duplicate enrolment and overselling.
10. All timestamps are stored in UTC and formatted for the user's selected/browser timezone.
11. Payment lifecycle is simulated: pending, success, failed, cancelled and refunded. No gateway credentials or payment-card data are required.
12. Certificate PDFs are generated from completion rules and have opaque public verification IDs. Public verification exposes only certificate-safe fields.
13. Initial deployment instructions will target free tiers where feasible. A deployment is not claimed unless an actual deployment URL is verified.

## Architecture decisions

- **Workspace:** pnpm workspaces monorepo with apps/web, apps/api, packages/shared and docs.
- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS, accessible reusable UI primitives, TanStack Query for server state, React Hook Form + Zod for forms.
- **API:** Node.js + Express + TypeScript, versioned REST endpoints under /api/v1, OpenAPI documentation, modular route/controller/service/repository boundaries.
- **Database:** PostgreSQL + Prisma ORM and migrations.
- **Validation:** Shared Zod schemas where practical; server-side validation remains authoritative.
- **Authentication:** Argon2id password hashes; opaque rotating session/refresh credentials in HTTP-only cookies; CSRF protection for cookie-authenticated mutations; expiring hashed one-time verification/reset tokens.
- **Testing:** Vitest for unit tests, Supertest for API integration tests and Playwright for browser journeys. Test suites must be runnable locally and in CI.
- **Operations:** Docker Compose for local PostgreSQL and app dependencies; GitHub Actions for install, lint, typecheck, test and build.
- **API errors:** Stable JSON envelope with machine-readable code, human-readable message and optional field errors; no stack traces in production responses.
- **Observability:** Structured server logs with request IDs; never log passwords, tokens, private file contents or sensitive personal data.

## Data integrity decisions

- Use UUID primary keys.
- Use unique email addresses, course slugs, certificate verification IDs and payment idempotency keys.
- Enforce one active enrolment per student/cohort with a database uniqueness constraint and transaction-safe capacity check.
- Keep historical records where needed; use status transitions and selective soft deletion rather than cascading away academic history.
- Model course content independently from cohorts; cohort staff and cohort enrolments are separate relationships.
- Store assignment submission versions independently so resubmissions remain auditable.
- Store audit events append-only for sensitive administrative actions.

## Security decisions

- Deny by default; check role, ownership and cohort membership at the API boundary.
- Use strict CORS allowlists, secure cookie settings in production, CSRF tokens, request-size limits, rate limits and safe security headers.
- Validate and normalise all input; use Prisma parameterisation and avoid unsafe raw SQL.
- Treat uploaded files as untrusted; validate metadata and content, store privately and serve through authorised handlers.
- Keep secrets out of source control; commit .env.example only.
- Seed only fictional users, emails and course data.

## UX decisions

- Premium, original SaaS visual language: light neutral surfaces, navy text, indigo primary, green success, orange pending and red error.
- Inter/Geist-compatible typography, consistent spacing, responsive collapsible sidebar and top bar.
- Every major view includes loading, empty, error and success states.
- Keyboard navigation, visible focus, semantic landmarks, accessible labels and contrast are required.
- Student, Instructor, Mentor, Administrator and Super Admin navigation is role-specific, but server permissions are authoritative.

## Scope boundaries

The MVP prioritises the complete critical learning journey: account creation, course discovery, instructor course creation, admin approval, cohort creation, safe enrolment, lessons/progress, assignment submission, grading, completion and public certificate verification. Advanced payment integrations, in-platform video conferencing, native mobile apps, AI recommendations and microservices are out of scope.
