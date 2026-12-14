# Task API

Read docs/PLAN.md first. Keep all repository content in English. Inspect the repository before editing. Preserve unrelated work.

- Use NestJS with its default HTTP adapter, strict TypeScript, PostgreSQL and TypeORM. Use compatible versions, a lockfile and checked-in migrations. Keep synchronize disabled in every environment. Share entity metadata and migrations between the CLI and the application. Never reset a shared database.
- Keep one TasksModule. Controllers handle HTTP, DTOs enforce the contract, a guard verifies identity and TasksService owns policy and queries through the injected TypeORM Repository<Task>. Avoid extra layers without a concrete use.
- Take ownerId from a verified subject only. Scope reads and mutations in the database. Never log tokens, bodies, task contents or database URLs. Keep signing keys out of Git and the runtime image.
- Use the same validation and auth configuration in HTTP tests as in the running app. Test against a dedicated PostgreSQL database.
- Work one phase at a time. Report changed files, commands actually run, failures and remaining risks. Ask before expanding scope. Never fabricate test results, timings or human review.
- Keep the README short. Verify every documented command. Update the architecture note to match the final code and distinguish proposed integration from working features.

## Confirmed decisions

- Build personal tasks only. No roles, teams, boards, registration or login.
- Assume Laravel signs RS256 access tokens in production. Simulate it locally with a CLI helper. No live Laravel or React dependency.
- Use npm, Jest and Supertest. Scaffold in this repository root without replacing the existing instructions, docs, Git metadata or ignore rules.
