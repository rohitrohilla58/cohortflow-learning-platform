# Official documentation and compatibility notes

Research checked on 2026-12-30. Package manifests use maintained major/minor ranges; a lockfile must be generated and committed before treating installs as fully reproducible.

| Component | Decision | Official documentation and rationale |
|---|---|---|
| Node.js | Node 24 LTS | Node release schedule recommends Active/Maintenance LTS for production: https://nodejs.org/en/about/previous-releases |
| Next.js | 16.x App Router | Official installation guide supports pnpm, TypeScript, App Router and requires Node 20.9+: https://nextjs.org/docs/app/getting-started/installation |
| React | 19.x | Next.js recommends explicitly declaring react and react-dom for tooling compatibility. |
| Tailwind CSS | 4.x | Official Next.js integration uses @tailwindcss/postcss and @import "tailwindcss": https://tailwindcss.com/docs/installation/framework-guides/nextjs |
| shadcn/ui | Source-based accessible component conventions | Official Next.js setup: https://ui.shadcn.com/docs/installation/next. Components can be added as source, avoiding a runtime framework dependency. |
| Express | 5.x | Official API and async error handling: https://expressjs.com/en/5x/api/ and https://expressjs.com/en/5x/guide/error-handling/ |
| Prisma | 7.x | Prisma 8 is current, but Prisma 7 remains maintained through 22 June 2028. Pinning v7 avoids the Prisma 8 contract/client API transition while retaining supported PostgreSQL ORM functionality: https://www.prisma.io/docs/orm/release-status and https://www.prisma.io/docs/orm/v7 |
| PostgreSQL | 17 | PostgreSQL 17 is used as the local development container major. |
| TanStack Query | 5.x | Official React docs describe server-state fetching, caching and synchronisation: https://tanstack.com/query/latest/docs/framework/react/overview |
| React Hook Form | 7.x | Official getting-started guide: https://react-hook-form.com/get-started |
| Zod | 4.x | Official documentation: https://zod.dev |
| Vitest | 4.x | Official guide; current guide requires Node 22.12+ and Vite 6.4+: https://vitest.dev/guide/ |
| Playwright | 1.x | Official E2E framework supports Chromium, WebKit and Firefox and documents CI setup: https://playwright.dev/docs/intro |
| Docker Compose | Compose v2 | Official docs describe multi-container local environments and lifecycle commands: https://docs.docker.com/compose |
| GitHub Actions | actions workflow | Official docs: https://docs.github.com/actions |

## Compatibility policy

- Use Node 24 LTS, satisfying the documented Next.js and Vitest minimums and Prisma 7's supported Node ranges.
- Use Prisma 7 rather than Prisma 8 for this project because Prisma's official release-status page identifies the v8 contract/client changes and confirms v7 remains maintained. The API and migrations will follow the v7 documentation.
- Re-check current official docs before introducing additional packages or upgrading a major version.
- Package manifests currently use semver ranges. A pnpm lockfile still needs to be generated in an environment with package-registry access.
