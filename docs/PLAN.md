# Task API delivery plan

Target budget: four hours. Estimates are planning assumptions, not measurements. The assignment requires persistence, validation, tests, a short README and a one-page architecture note covering scale, PHP, React and AI use. JWT and Swagger are our choices. Starting the whole application with Docker Compose, without a local Node.js installation, is a required deliverable of this project.

## Contract

Personal tasks only. No UI, accounts, shared boards, roles, external services or PHP implementation.

| Method and path | Expected result |
| --- | --- |
| POST /api/v1/tasks | 201 with the created task |
| GET /api/v1/tasks | 200 with {data, meta: {total, limit, offset, hasMore}}. Optional search (1–255, trimmed), status, sortBy createdAt, updatedAt or title (createdAt), sortOrder asc or desc (desc), limit 1–100 (20), offset a nonnegative safe integer (0). id breaks ties in the same direction. Unknown parameters are rejected. |
| GET /api/v1/tasks/{id} | 200 with the task |
| PATCH /api/v1/tasks/{id} | 200 with updated fields. Reject an empty change. |
| DELETE /api/v1/tasks/{id} | 204 with no body. Hard delete; repeating it returns 404. |

All API routes carry the global `api` prefix and URI version (default `1`), set in `configureApp`; controllers declare resource paths only. Swagger UI at /docs and a health endpoint at /health stay outside the versioned API. The health controller is excluded from the prefix and version-neutral.

Expose id, title, description, status, createdAt and updatedAt. Keep ownerId private. Single resources are unwrapped. total counts the owner's matches before pagination, and hasMore is offset + returned < total. search is a case-insensitive part of the title (ILIKE) with %, _ and backslash taken literally.

**IDs.** One database allocates bigint identity keys. Return them as decimal strings in JSON and OpenAPI. Validate path IDs as canonical positive decimal strings from 1 through 9223372036854775807. Never convert them through Number or ParseIntPipe. Sequential IDs reveal approximate volume, which is acceptable here, and need the same ownership checks as UUIDs.

**Validation.** Trim title before validating 1–255 characters. Accept description up to 2,000 characters or null. Status defaults to todo. Allow todo, in_progress and done, including reopening. PATCH preserves omitted fields, and only description may be null. Reject extra properties, wrong types, NUL characters, invalid IDs and invalid query values with 400. Skip PATCH validation only for undefined, because IsOptional and the default PartialType also skip null. Keep implicit conversion off and convert only limit and offset, from digit strings.

**Errors.** Use standard NestJS exceptions. A global filter keeps server and parser errors to their status text and adds requestId to every error body. Unknown paths return JSON 404.

**Logging.** Pino through nestjs-pino: JSON in production, pino-pretty in development, LOG_LEVEL. The server generates a request ID, returned as X-Request-ID. Access logs hold requestId, method, route pattern, status and duration; task.created, task.updated and task.deleted hold identifiers and changed field names only.

## Database rules

- Use timestamptz(3), a task_status enum and an index on (owner_id, created_at, id). PostgreSQL scans it backwards for the list order.
- The application and the CLI discover compiled migrations in `database/migrations`; there is no list to maintain.
- Keep synchronize off and TypeORM logging off, because query logs include parameters. Run migrations as an explicit step, never at application startup.
- Put both id and ownerId in every read and mutation predicate. Never load and then save(), because its UPDATE filters by primary key only.
- Use repository update() and delete() with plain criteria objects. They throw on null and undefined values. The update query builder does not.
- Use RETURNING to avoid a second read. It yields raw column names including owner_id, so map rows explicitly to the response.

## Authentication rules

Pin RS256 and check signature, issuer, audience and a nonempty string sub. Require exp explicitly, because jsonwebtoken accepts tokens without it. The API receives only the public key. The private key stays with the local token helper.

## Milestones

1. **Foundation (50 min).** Scaffold, strict TypeScript, validated environment, PostgreSQL in Compose, TypeORM, Task entity, initial migration, build and lint.

   **1.1. Docker-first development (35 min).** Moved up from a later milestone, so that every following milestone is built and checked in containers. Multi-stage Dockerfile, migration service, development override with reload, and Makefile.
2. **First vertical slice (45 min).** Local key generation and token helper for two short-lived identities, JWT guard, create and read. Return 401 for invalid credentials and 404 for foreign or missing tasks.
3. **Complete the contract (45 min).** Scoped list with total, search, sorting and pagination, update and hard delete, strict DTOs, Swagger UI at /docs, readiness at /health and structured Pino logs. Never log tokens, bodies or task contents.
4. **Exercise the API (55 min). Done.** HTTP tests with real signed tokens against PostgreSQL, sharing the application's configuration function. Cover CRUD, ownership, owner injection, validation boundaries, null and NUL handling, malformed IDs, pagination, and missing, expired and no-exp tokens, wrong issuer, audience and algorithm. An empty PATCH body must return 400: TasksService enforces it, not the DTO. Check persistence after an application restart. Add unit tests only for custom logic. The tests live in `test/integration`; persistence across a restart is checked by starting a second application instance, not by restarting containers.
5. **Handoff and clean run (45 min).** Write README.md, update ARCHITECTURE.md to reflect the final code and AI use, then follow the README in an isolated Compose project. Verify build, lint, tests and a two-user smoke test. Inspect the diff for secrets.

These estimates total about 4 h 35 min. The container work pushes the plan past the budget. If time runs short, reduce Swagger detail first. Keep ownership and authentication tests, containers and the clean run.

## Container design

Built in milestone 1.1, except keys (milestone 2) and db-test and test (milestone 4). compose.yaml is the default for reviewers. compose.dev.yaml adds watch mode and one-shot tooling services, mounts only source directories (src/, and scripts/ for tools), and keeps dependencies and build output in containers.

- **db:** PostgreSQL with a health check. Done in milestone 1.
- **keys:** a one-shot service that creates a development key pair in named volumes if none exists. The API mounts only the public key.
- **migrate:** a one-shot service from the application image that starts once db is healthy.
- **api:** starts after keys and migrate succeed. Multi-stage Dockerfile, production dependencies only, non-root user.
- **db-test:** a separate database with temporary storage and no published port, on an internal network behind a test profile.
- **test:** runs unit and integration tests once db-test is healthy. Tests apply the real migrations and truncate only after confirming the host, database (task_api_test) and user (task_test).

## Stretch work

Only after a clean run: a CI workflow running the verified commands. Document optimistic concurrency instead of building it.
