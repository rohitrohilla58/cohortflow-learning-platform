# CohortFlow — Progress Log

## Current status

- Repository: rohitrohilla58/cohortflow-learning-platform, public, default branch main.
- Product assumptions and architecture decisions are documented in docs/DECISIONS.md and docs/PLAN.md.
- Monorepo: pnpm workspaces, Next.js, Express API, shared TypeScript package, Tailwind CSS, Biome, Docker PostgreSQL and GitHub Actions.
- Authentication: student registration, verification/reset token flows, Argon2id, HTTP-only session cookies, CSRF validation, refresh/logout and server-side role middleware.
- Public product: dynamic published course catalogue/detail, instructor directory and public informational/legal pages.
- Course builder: instructor draft creation, module/lesson curriculum API, submit-for-review and admin approval/rejection.
- Cohort/payment: cohort creation/discovery, serializable enrolment with duplicate/capacity/deadline checks and simulated payment outcomes.
- Student learning: enrolled-course listing, protected lesson workspace, lesson progress and progress percentage.
- Live sessions: instructor scheduling, cohort membership-gated meeting links, status changes and attendance.
- Assignments: instructor creation, text/URL submissions, version history, deadline handling, grading, feedback and resubmission requests.
- Quizzes: single/multiple-choice API, server-side scoring, time-limit validation and attempt history; student and instructor screens.
- Community: cohort-only posts/comments/reactions/follows, accepted answers and admin moderation reports.
- Notifications: in-app centre, read actions and preferences; development email previews print to console.
- Certificates: configurable course completion thresholds, enrolment completion, PDF generation and public verification.
- Administration: analytics, user status management, course review, moderation, support queue, settings/audit APIs.
- Support: user ticket creation/tracking and administrator ticket status updates.
- Documentation: README, plan, decisions, progress, tech-stack references, API route index, OpenAPI 3.1 subset and beginner-friendly interview guide.

## Verification ledger

| Check | Status | Evidence |
|---|---|---|
| GitHub repository access | Verified | Exact repository and main branch used. |
| Prisma schema push/generation | Passed on earlier schema | CI run 52715863458; revalidate after latest completionRules changes. |
| Lint | Fixes applied; rerun pending | Run 52722426282 still reported 7 lint diagnostics from the preceding source snapshot; explicit button types, effect dependencies, list keys, semantic markup and remaining route assertions have since been corrected. A fresh run is required to verify the result. |
| Latest lint/typecheck/test/build | Not yet verified | A fresh complete CI run is still required. |
| Core enrolment domain tests | Present | Vitest domain tests committed. |
| Quiz scoring tests | Present | Exact single/multiple-answer tests committed. |
| Full browser journeys | Not yet verified | Fresh clone and seeded browser run still required. |
| Deployment | Not deployed | No hosting account or deployment permission was used. |
| Screenshots | Not captured | Must be taken from a running, verified build. |

## Known limitations

- No pnpm lockfile yet; generate and commit it with package-registry access.
- The email sender is a development console preview; production delivery is not configured.
- File upload/private object storage are not complete; submissions accept text and external URLs.
- Live video is an external Meet/Zoom link.
- Payments are simulated and do not process real money.
- Rate limiting is process-local and needs a shared store for multi-instance deployment.
- OpenAPI is a documented subset; not every route is fully described yet.
- No deployment has been performed.
- GitHub Actions must be rerun and inspected before claiming the finish line is met.

## Execution constraints

Repository changes are being made through the GitHub connection. There is no connected local checkout/terminal in this session, so dependency installation and direct local execution are unavailable. GitHub Actions is the verification path; inspect its run logs before marking checks passed.
