# CohortFlow — Build Plan

## Delivery strategy

Build a tested modular monolith in the existing repository. Work in the milestone order requested, keep each milestone as a real commit, and never manufacture history. Every feature includes tests alongside implementation. If repository tooling prevents local execution, record that limitation and use GitHub Actions as the authoritative verification path; do not describe a check as passing until its run is observed.

## Milestones

1. **Repository foundation:** workspace layout, shared tooling, docs, environment example, Docker Compose, contribution conventions.
2. **Data layer:** PostgreSQL/Prisma schema, migrations, fictional seed data, schema validation.
3. **Identity:** registration, email verification, login/logout/session refresh, password reset, Argon2id, CSRF, role and ownership middleware.
4. **Design system and public experience:** tokens, accessible primitives, landing/catalogue/course details/instructor directory/static legal and support pages/auth screens.
5. **Courses:** course/module/lesson APIs, builder, draft and approval lifecycle, public course catalogue.
6. **Cohorts and simulated payments:** cohort lifecycle, transaction-safe enrolment/capacity, idempotent simulated payment flow and receipts.
7. **Student experience:** dashboard, enrolled courses, lesson workspace, progress and resume.
8. **Live learning:** sessions, UTC scheduling, external meeting links, attendance and recordings.
9. **Assignments and quizzes:** rubric, submission versions, grading/feedback, quiz attempts and scoring.
10. **Community and notifications:** cohort-scoped posts/comments/reactions/follows/reports, announcements, in-app notifications and dev email output.
11. **Instructor and mentor tools:** scoped dashboards, cohort staff permissions, reviews, discussions and analytics.
12. **Administration:** user/course/cohort/enrolment management, reports, support, settings, audit logs and certificates/PDF verification.
13. **Quality:** unit/API/browser tests, accessibility and security checks, bug fixes, complete critical user journeys.
14. **Release:** CI, production build, screenshots, ER diagram, README, interview guide and deployment instructions/status.

## Definition of done per feature

- UI states: loading, empty, error, success and responsive layouts.
- API validation and consistent errors.
- Authentication, role, ownership and cohort-membership checks where relevant.
- Database constraints and transaction boundaries for integrity-sensitive operations.
- Unit and integration tests; browser coverage for critical workflows.
- Documentation and realistic fictional seed data.

## Final acceptance checks

- Fresh clone follows README instructions.
- Lint, typecheck, tests and production build pass in CI.
- Student journey: register, verify, login, enrol, learn, submit, receive grade, satisfy completion rules, download certificate and verify it publicly.
- Instructor journey: create course and cohort, publish sessions/assignments, grade student work.
- Admin journey: approve course, manage users/cohorts/enrolments and inspect audit records.
- No secrets, real user data or real payment processing in the repository.
