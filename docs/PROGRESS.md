# CohortFlow — Progress Log

Last updated: 30 December 2026

## Current implementation

CohortFlow is a pnpm monorepo with a Next.js frontend, an Express API, a shared TypeScript package, PostgreSQL/Prisma, Tailwind CSS, Biome and a GitHub Actions workflow.

The current implementation includes:

- **Accounts:** student registration, login, email-verification and password-reset token flows, Argon2id password hashing, HTTP-only session cookies, CSRF checks, refresh/logout and server-side role middleware.
- **Public pages:** published course catalogue and course details, instructor directory, and public informational/legal pages.
- **Course management:** instructor draft creation, module/lesson curriculum APIs, submission for review, and administrator approval or rejection.
- **Cohorts and enrolment:** cohort creation and discovery, plus transactional enrolment checks for duplicates, capacity and deadlines. Payment outcomes are simulated.
- **Learning:** enrolled-course listing, protected lesson workspace, lesson progress and progress percentage.
- **Live sessions:** instructor scheduling, cohort-membership-gated meeting links, session status changes and attendance.
- **Assignments:** assignment creation, text/URL submissions, submission versions, deadlines, grading, feedback and resubmission requests.
- **Quizzes:** single- and multiple-choice questions, server-side scoring, time-limit validation and attempt history.
- **Community:** cohort-only posts, comments, reactions, follows, accepted answers and moderation reports.
- **Notifications:** in-app notifications, read actions and preferences. Email messages are development previews written to the console.
- **Certificates:** course-completion rules, enrolment completion, PDF generation and public verification.
- **Administration and support:** analytics, user status management, course review, moderation, support tickets, settings and audit APIs.

## Verification

The latest inspected GitHub Actions run is [run #171](https://github.com/rohitrohilla58/cohortflow-learning-platform/actions/runs/52724188836), triggered by the README update commit. The quality job completed successfully.

| Check | Result | Evidence |
|---|---|---|
| Prisma schema validation | Passed | Run 52724188836 |
| Prisma client generation | Passed | Run 52724188836 |
| Schema setup for integration checks | Passed | Run 52724188836 |
| Biome lint | Passed | Run 52724188836 |
| TypeScript typecheck | Passed | Run 52724188836 |
| Vitest test suite | Passed | Run 52724188836 |
| Production build | Passed | Run 52724188836 |
| Playwright Chromium setup | Passed | Run 52724188836 |
| Browser smoke tests | Passed | Run 52724188836 |

The current test coverage includes selected domain/unit tests, Supertest checks for the API health and 404 responses, and Playwright smoke tests for the login and registration pages. This does **not** establish that the complete learning journey or every permission boundary has been tested in a browser.

## Remaining work and known limitations

- A pnpm lockfile has not yet been generated and committed.
- Email verification and password-reset messages are development console previews; production email delivery is not configured.
- Assignment submissions accept text and external URLs. Private file uploads, object storage and authorised file downloads are not implemented.
- Live sessions use external meeting links; in-platform video is not implemented.
- Payments are simulated; no real payment gateway or money movement is involved.
- Rate limiting uses a process-local store. A shared store is needed for multi-instance deployment.
- The OpenAPI document is a subset of the API; not every route is fully described.
- Full multi-role browser journeys remain to be tested, including enrolment, lesson completion, assignment grading and certificate verification.
- No public deployment has been completed.
- Screenshots from a verified running deployment have not been captured.

## Development note

Repository changes in this work session were made through the GitHub repository connection. There was no connected local checkout available for running commands directly in a local terminal. GitHub Actions was used to verify the committed code. The results above describe the checks that actually ran; they should not be read as proof that the outstanding work is complete.
