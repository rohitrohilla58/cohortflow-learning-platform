# Official documentation and compatibility notes

Research checked on 2026-12-30. Package manifests use maintained major/minor ranges; a lockfile must be generated and committed before treating installs as fully reproducible.

| Component | Decision | Official documentation and rationale |
|---|---|---|
| Node.js | Node 24 LTS | Active/Maintenance LTS is recommended for production: https://nodejs.org/en/about/previous-releases |
| Next.js | 16.x App Router | https://nextjs.org/docs/app/getting-started/installation |
| React | 19.x | Explicitly declared alongside Next.js for tooling compatibility. |
| Tailwind CSS | 4.x | Official Next.js integration: https://tailwindcss.com/docs/installation/framework-guides/nextjs |
| shadcn/ui | Source-based accessible component conventions | https://ui.shadcn.com/docs/installation/next |
| Express | 5.x | API and async errors: https://expressjs.com/en/5x/api/ and https://expressjs.com/en/5x/guide/error-handling/ |
| Prisma | 7.x | Prisma 8 is current; Prisma 7 remains maintained until 22 June 2028: https://www.prisma.io/docs/orm/release-status and https://www.prisma.io/docs/orm/v7 |
| PostgreSQL | 17 | Local development database container. |
| TanStack Query | 5.x | https://tanstack.com/query/latest/docs/framework/react/overview |
| React Hook Form | 7.x | https://react-hook-form.com/get-started |
| Zod | 4.x | https://zod.dev |
| Vitest | 4.x | https://vitest.dev/guide/ |
| Playwright | 1.x | https://playwright.dev/docs/intro |
| Docker Compose | Compose v2 | https://docs.docker.com/compose |
| Argon2 | node-argon2, Argon2id | https://github.com/ranisalt/node-argon2 |
| cookie-parser | 1.4.x | https://expressjs.com/en/resources/middleware/cookie-parser/ |
| express-rate-limit | 8.x | https://github.com/express-rate-limit/express-rate-limit |
| GitHub Actions | Workflow-based CI | https://docs.github.com/actions |

## Compatibility policy

- Use Node 24 LTS, satisfying Next.js, Vitest and Prisma 7 documented requirements.
- Prisma 7 requires a PostgreSQL driver adapter and uses the prisma-client generator with an explicit output path. Configuration is in apps/api/prisma.config.ts; see https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction and https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators.
- Cookie-based authentication uses HTTP-only session cookies and a separate CSRF cookie/header pair. cookie-parser only parses cookies; it is not itself an authentication or CSRF control.
- Rate limiting uses an in-memory store for the single-process MVP. A shared store is required before multi-instance production deployment.
- Re-check official docs before introducing packages or upgrading a major version.
- Package manifests use semver ranges. A pnpm lockfile still needs to be generated and committed in an environment with package-registry access.
