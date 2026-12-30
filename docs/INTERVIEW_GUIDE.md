# CohortFlow — Beginner-Friendly Interview Guide

## 1. Thirty-second project explanation

CohortFlow is a cohort-based Learning Management System. A course is the reusable learning programme; a cohort is a scheduled batch with its own instructor, dates, capacity and enrolled students. Students can enrol, access lessons, track progress, attend scheduled live sessions, submit assignments, attempt quizzes, participate in private cohort discussions and earn a verifiable certificate. Instructors manage courses, cohorts, sessions, assignments and grading. Administrators manage users, approvals, support, reports and platform settings. The project is a modular monolith in a TypeScript monorepo, with a Next.js frontend, Express REST API and PostgreSQL database accessed through Prisma.

## 2. Architecture at a glance

~~~mermaid
flowchart TD
  Browser[Student / Instructor / Mentor / Admin]
  Web[Next.js + React + TypeScript]
  API[Express REST API /api/v1]
  Auth[Authentication + RBAC + CSRF]
  Services[Domain routes and services]
  DB[(PostgreSQL)]
  PDF[pdf-lib certificate generator]
  Browser --> Web
  Web --> API
  API --> Auth
  Auth --> Services
  Services --> DB
  Services --> PDF
~~~

The API is a modular monolith, not a collection of microservices. Routes validate requests, call domain logic and access the database. PostgreSQL is the source of truth.

## 3. Main technology choices

- Next.js and React render public pages and authenticated workspaces; client components handle interactive forms and dashboards.
- TypeScript catches data-shape errors before runtime and shares types across the codebase.
- Tailwind CSS provides responsive utility styling.
- Express exposes versioned REST endpoints and middleware.
- Prisma and PostgreSQL model relational data and enforce foreign keys, unique constraints and transactions.
- Zod validates untrusted request bodies on the server.
- Argon2id hashes passwords; raw passwords are never stored.
- Vitest, Supertest and Playwright are intended for unit, API integration and browser tests respectively.

## 4. Important data model concepts

- User has a role and account status; Profile stores public profile fields.
- Course owns CourseModule records; each module owns ordered Lesson records.
- Cohort references a course and instructor. It is the scheduled batch.
- Enrolment connects a student to a cohort and has a lifecycle status.
- LessonProgress records each learner's completion and last-viewed time.
- LiveSession belongs to a cohort; Attendance connects a session to a student.
- Assignment belongs to a cohort; Submission is unique per assignment/student and SubmissionVersion preserves resubmissions.
- Quiz owns questions and options; QuizAttempt stores learner answers and score.
- Post, Comment, Reaction, Follow and Report support private cohort discussions and moderation.
- Notification and Preference manage user alerts.
- Certificate has a unique verification ID; public verification reveals only certificate-safe fields.
- Payment is simulated. SupportTicket, Setting and AuditLog support operations.

## 5. Important engineering decisions

### Why separate Course and Cohort?
A course describes content once. Multiple cohorts can run the same course at different dates, with different instructors or capacity. This avoids duplicating the syllabus for every batch.

### How is overselling prevented?
Enrolment runs inside a serializable database transaction. It checks cohort state, deadline and reservations, while a unique constraint prevents duplicate student/cohort enrolments. The API retries serialization conflicts and returns a conflict response when capacity is unavailable.

### How does authentication work?
Passwords are hashed with Argon2id. Sessions use HTTP-only cookies. Cookie-authenticated mutations require a CSRF token header matching the CSRF cookie and session token. The server checks role and ownership on protected routes.

### How are assignments graded?
A student submits text or a project URL. The API stores a submission and an immutable version record. An authorised instructor or assigned mentor can grade within the assignment's maximum marks, leave feedback or request a resubmission.

### How are quizzes scored?
The server stores the answer key. The student API never returns isCorrect. On submission, the server validates that selected options belong to each question, compares the answer set with the stored key and calculates the score. Multiple-choice questions require an exact set match; no partial credit is awarded.

### How are certificates earned?
The completion endpoint evaluates lesson completion, attendance, graded assignments and passed quizzes against the course completionRules. When thresholds are met, the enrolment is completed and a certificate is created. pdf-lib renders the PDF; public verification returns only learner name, course, issue date and verification ID.

### Why simulated payments?
The project is a portfolio demo. The simulated provider exercises pending/success/failed/cancelled states and idempotency without handling real money, payment cards or gateway credentials.

## 6. Code walkthrough

1. apps/web/app/page.tsx — public landing page.
2. apps/web/app/courses/[slug]/page.tsx — course details and enrolment.
3. apps/api/src/app.ts — Express middleware and route registration; apps/api/src/server.ts starts the listener.
4. apps/api/src/middleware/auth.ts — session, CSRF and role enforcement.
5. apps/api/src/routes/cohorts.ts — enrolment transaction.
6. apps/api/src/routes/assignments.ts — submissions and grading.
7. apps/api/src/domain/quiz.ts — deterministic quiz scoring.
8. apps/api/src/routes/certificates.ts — completion checks and PDF generation.
9. apps/api/prisma/schema.prisma — relationships and constraints.

## 7. Likely interview questions

**What is a REST API?** A set of HTTP endpoints that expose resources and actions using methods such as GET, POST, PATCH and DELETE. CohortFlow uses JSON responses under /api/v1.

**What is Express middleware?** A function that runs during the request/response lifecycle. CohortFlow uses middleware for authentication, role checks, CSRF, security headers, request logging and error handling.

**Authentication vs authorisation?** Authentication identifies the user. Authorisation decides what that user can do. CohortFlow performs both on the server.

**Why PostgreSQL?** The product has strongly related records and needs transactions, foreign keys and uniqueness constraints for enrolments, submissions and certificates.

**What is a database transaction?** A group of operations that succeed or fail together. It protects capacity-sensitive enrolment from concurrent requests.

**What is an ORM?** A tool that maps application models to database tables. Prisma provides typed queries and schema-driven database operations.

**How do you prevent a student from reading another cohort's lessons?** The API verifies a confirmed/completed enrolment for the requested cohort before returning lesson content. Hiding links in the UI is not enough.

**What would you improve before production?** Complete private file storage and virus scanning, add a shared rate-limit store, integrate transactional email, expand test coverage, run a security review, create a lockfile, use reviewed database migrations, configure monitoring/backups and deploy to a managed host.

## 8. Tests and verification

The CI workflow validates/generates Prisma, applies the schema to temporary PostgreSQL, runs Biome lint, TypeScript checks, Vitest, production builds and Playwright Chromium smoke tests. Supertest checks the API health response and consistent 404 contract. The browser smoke tests verify the registration and login pages render accessible forms. The complete cross-role path from registration through enrolment, grading and certificate verification still needs a dedicated seeded end-to-end scenario.

## 9. Honest implementation limitations

- The app has not been deployed; no hosting account was connected.
- A pnpm lockfile still needs to be generated and committed.
- GitHub Actions has not yet passed on the latest complete source tree; the last inspected run failed during lint and fixes were committed afterward. Re-run and inspect CI before claiming a green build.
- End-to-end journeys still need full execution against a fresh clone and seeded database.
- Live video is an external Meet/Zoom link, not an in-app video system.
- Payments are simulated; no real money is processed.
- Development email is a console preview; production email delivery is not configured.
- File upload/private object storage is not complete.
- Screenshots must be captured from a running build; no fabricated screenshots are included.
