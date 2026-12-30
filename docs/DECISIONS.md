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
8. File upload/private object storage is not complete in this MVP. Assignment submissions currently accept text and external URLs; uploaded file attachments require a private storage adapter, content validation and authorised download endpoints before production.
9. PostgreSQL is the source of truth. Capacity-sensitive enrolment uses transactions and database constraints to prevent duplicate enrolment and overselling.
10. All timestamps are stored in UTC and formatted for the user's selected/browser timezone.
11. Payment lifecycle is simulated: pending, success, failed, cancelled and refunded. No gateway credentials or payment-card data are required.
12. Certificate PDFs are generated from completion rules and have opaque public verification IDs. Public verification exposes only certificate-safe fields.
13. Initial deployment instructions will target free tiers where feasible. A deployment is not claimed unless an actual deployment URL is verified.

## Architecture decisions

- **Workspace:** pnpm workspaces monorepo with apps/web, apps/api, packages/shared and docs.
- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS and accessible reusable UI primitives. TanStack Query and React Hook Form are included in the workspace; not every page has been migrated to them yet, and many current forms use native React state.
- **API:** Node.js + Express + TypeScript, versioned REST endpoints under /api/v1, OpenAPI documentation, modular route/controller/service/repository boundaries.
- **Database:** PostgreSQL + Prisma ORM and migrations.
- **Validation:** Shared Zod schemas where practical; server-side validation remains authoritative.
- **Authentication:** Argon2id password hashes; opaque rotating session/refresh credentials in HTTP-only cookies; CSRF protection for cookie-authenticated mutations; expiring hashed one-time verification/reset tokens.
- **Testing:** Vitest for selected domain/unit tests, Supertest for API integration tests and Playwright for browser journeys. Current automated coverage is incomplete; full critical-journey tests remain a delivery task.
- **Operations:** Docker Compose for local PostgreSQL; GitHub Actions for install, lint, typecheck, test and build. The latest complete CI run must be green before release.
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
- Use strict CORS allowlists, secure cookie settings in production, CSRF tokens, request-size limits, rate limits and safe security headers. The current rate-limit store is process-local; multi-instance production requires a shared store.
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

## Additional implementation assumptions

- Payments are explicitly simulated; there is no payment gateway and no real money movement.
- Live sessions use external meeting links; no in-platform video transport is implemented.
- Development email is logged as a console preview; production email delivery requires a provider and verified sender domain.
- The API exposes a partial OpenAPI 3.1 contract at /api/openapi.yaml; docs/API.md supplements it.
- A pnpm lockfile and screenshots from a verified running build remain outstanding.
- The app has not been deployed; deployment must not be claimed until a real public URL is tested.

## Scope boundaries

The MVP prioritises the complete critical learning journey: account creation, course discovery, instructor course creation, admin approval, cohort creation, safe enrolment, lessons/progress, assignment submission, grading, completion and public certificate verification. Advanced payment integrations, in-platform video conferencing, native mobile apps, AI recommendations and microservices are out of scope.
