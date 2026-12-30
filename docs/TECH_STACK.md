# Official documentation and compatibility notes

Research checked on 2026-12-30. Version ranges are pinned by major/minor in package manifests. A pnpm lockfile still needs to be generated and committed in an environment with package-registry access.

| Component | Selected version/range | Official documentation and decision |
|---|---|---|
| Node.js | 24.11+ (24 LTS) | https://nodejs.org/en/about/previous-releases — current LTS line. |
| pnpm | 10.x | https://pnpm.io/installation — workspace package manager. |
| Next.js | 16.x App Router | https://nextjs.org/docs/app — routing, layouts and React server/client components. |
| React | 19.x | https://react.dev/reference/react — component and hook APIs. |
| TypeScript | 5.9.x | https://www.typescriptlang.org/docs/ — strict typing across web and API. |
| Tailwind CSS | 4.x | https://tailwindcss.com/docs — utility-first styling. |
| shadcn/ui | Source-based conventions | https://ui.shadcn.com/docs — accessible editable primitives; bespoke components are used where shadcn components have not yet been added. |
| Express | 5.x | https://expressjs.com/en/guide/routing.html — REST routing and middleware. |
| Prisma | 7.x | https://www.prisma.io/docs/orm/v7 — kept on supported Prisma 7; Prisma 8 is current and requires a planned major migration. |
| PostgreSQL | 17 | https://www.postgresql.org/docs/17/ — relational source of truth and transactional enrolment. |
| TanStack Query | 5.x | https://tanstack.com/query/latest/docs/framework/react/overview — server-state caching and synchronisation. |
| React Hook Form | 7.x | https://react-hook-form.com/get-started — form state and validation integration. |
| Zod | 4.x | https://zod.dev/ — runtime request validation. |
| Argon2 | node-argon2 0.44.x | https://github.com/ranisalt/node-argon2 — Argon2id password hashing. |
| pdf-lib | 1.17.x | https://pdf-lib.js.org/docs/api/classes/pdfdocument — server-side certificate PDF generation. |
| Vitest | 4.x | https://vitest.dev/guide/ — unit and domain tests. |
| Supertest | 7.x | https://github.com/ladjs/supertest — HTTP-level Express integration tests. |
| Playwright | 1.x | https://playwright.dev/docs/intro — browser end-to-end tests. |
| Docker Compose | v2 | https://docs.docker.com/compose/ — local PostgreSQL orchestration. |
| GitHub Actions | hosted workflow | https://docs.github.com/en/actions — CI quality gate. |

## Compatibility policy

- Node 24 is the selected runtime for the Next.js, Prisma 7 and test toolchain.
- Prisma 7 uses a PostgreSQL driver adapter and explicit Prisma client output. Configuration is in apps/api/prisma.config.ts. References: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction and https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators.
- Cookie authentication uses HTTP-only session cookies and a separate CSRF cookie/header pair. cookie-parser only parses cookies; it is not an authentication or CSRF control.
- Rate limiting currently uses an in-memory store for the single-process MVP. A shared store is required before multi-instance production deployment.
- Payments are simulated; no real gateway credentials or card data are needed.
- Video is hosted externally through Meet/Zoom links; CohortFlow stores session metadata and access checks, not video transport.
- Email is printed as a development preview. Production transactional email delivery still needs configuration.
- The API serves the OpenAPI 3.1 subset at /api/openapi.yaml. docs/API.md lists additional routes.
- Re-check official docs before introducing packages or upgrading a major version.
- Package manifests use semver ranges. A pnpm lockfile still needs to be generated and committed with package-registry access.
