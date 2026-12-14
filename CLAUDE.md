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
- Use npm, Vitest and Supertest. Scaffold in this repository root without replacing the existing instructions, docs, Git metadata or ignore rules.

## Docker-first development

- Run every application command (install, build, lint, format, test, migrations) inside containers. Never run npm, npx or node on the host. Neither developers nor reviewers need Node.js or PostgreSQL installed.
- Use the Makefile targets or the Docker Compose commands in README.md.
- Keep node_modules, dist and other build artifacts inside Docker. Only sources, package.json, package-lock.json and generated migrations are written to the host.
- `docker compose up --build` must work from a clean checkout without a .env file. Never add a default command that removes database volumes.

## File organization

- Give each entity, enum, service, controller, module, DTO, guard, pipe, decorator, validator, interface and type alias its own file. This applies to local declarations too. Keep each file in its feature directory and use descriptive kebab-case names such as `task.entity.ts`, `task-status.enum.ts` and `task-id.validator.ts`.
- The only exception is a file containing multiple interfaces and/or type aliases for the same entity or closely related logic. Keep such files dedicated to types. Never put an enum inside an entity file.

## API and structure

- Set the global `api` prefix and URI versioning (default `1`) in `configureApp`. Controllers declare resource paths only, such as `@Controller('tasks')`; never write `api` or a version into them. Swagger (/docs) and health (/health) stay outside the versioned API.
- Organize by feature module (`auth/`, `tasks/`) with subdirectories such as `dto/`, `entities/`, `enums/`, `guards/`, `validators/` and `pipes/`. Create a directory only when it holds a file. No barrel files.
- Put reusable validators and decorators under `common/`, and cross-cutting technical infrastructure (filters, logging, interceptors) under `infrastructure/`. Feature-specific code stays in its feature.
- Migrations in `src/database/migrations` are discovered automatically from the compiled output. Do not register or import them manually.
- Keep unit tests next to the code they cover, as `*.spec.ts`. Verify changes with `make build`, `make lint` and `make test`, inside containers.
