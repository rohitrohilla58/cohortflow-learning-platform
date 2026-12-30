# CohortFlow API Reference

Base path: /api/v1. All request bodies are JSON. Cookie-authenticated mutations require the CSRF header/cookie pair. Protected routes require a valid session and enforce role and ownership checks.

## Authentication
- POST /auth/register
- POST /auth/login
- POST /auth/logout
- POST /auth/refresh
- POST /auth/verify-email
- POST /auth/forgot-password
- POST /auth/reset-password
- GET /auth/me

## Courses and cohorts
- GET /courses, GET /courses/:slug
- GET /courses/mine/list (instructor/admin)
- GET /courses/pending/list (admin)
- POST /courses, PATCH /courses/:id, PUT /courses/:id/curriculum
- POST /courses/:id/submit, POST /courses/:id/decision
- POST /courses/:id/modules, POST /courses/modules/:moduleId/lessons
- GET /cohorts, GET /cohorts/:id, POST /cohorts
- POST /cohorts/:id/enrol, GET /cohorts/mine/list
- POST /payments/enrolments/:enrolmentId/simulate, GET /payments/mine

## Learning, sessions and assessments
- GET /learning/cohorts/:cohortId
- POST /learning/lessons/:lessonId/viewed, POST /learning/lessons/:lessonId/complete
- GET /sessions/cohorts/:cohortId, POST /sessions/cohorts/:cohortId
- GET /sessions/:sessionId/join, PATCH /sessions/:sessionId/status, POST /sessions/:sessionId/attendance
- GET /assignments/cohorts/:cohortId, POST /assignments/cohorts/:cohortId
- POST /assignments/:assignmentId/submissions, GET /assignments/:assignmentId/submissions
- POST /assignments/:assignmentId/submissions/:submissionId/grade
- GET /quizzes/cohorts/:cohortId, POST /quizzes/cohorts/:cohortId
- POST /quizzes/:quizId/start, POST /quizzes/attempts/:attemptId/submit, GET /quizzes/mine

## Community and notifications
- GET /community/cohorts/:cohortId, POST /community/cohorts/:cohortId
- POST /community/:postId/comments, POST /community/:postId/react, POST /community/:postId/follow, POST /community/:postId/report
- POST /community/:postId/comments/:commentId/accept
- GET /community/reports/list, PATCH /community/reports/:reportId
- GET /notifications/mine, PATCH /notifications/:notificationId/read, POST /notifications/read-all
- GET /notifications/preferences, PATCH /notifications/preferences

## Certificates, administration and support
- GET /certificates/mine, POST /certificates/enrolments/:enrolmentId/check
- GET /certificates/verify/:verificationId, GET /certificates/:certificateId/pdf
- GET /admin/analytics, GET /admin/users, PATCH /admin/users/:userId/status, PATCH /admin/users/:userId/role
- GET /admin/audit-logs, GET /admin/settings, PUT /admin/settings/:key
- POST /support/tickets, GET /support/tickets/mine, GET /support/tickets, PATCH /support/tickets/:ticketId

The OpenAPI subset is in docs/openapi.yaml and is served at /api/openapi.yaml. The route index above lists additional implemented endpoints.
