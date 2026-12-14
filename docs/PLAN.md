# Task API delivery plan

Target budget: four hours. Estimates are planning assumptions. Preserve the final verification window. The assignment requires persistence, validation, tests, a short README and a one-page architecture note covering scale, PHP, React and AI use. JWT, Swagger and Compose are candidate choices.

## Proposed contract

Personal tasks only. No UI, accounts, shared boards, roles, external services or PHP implementation.

| Method and path | Expected result |
| --- | --- |
| POST /v1/tasks | 201 with the created task |
| GET /v1/tasks | 200 with {items, limit, offset}. Optional status, limit 1–100 (20), offset >= 0 (0). Sort by createdAt DESC, id DESC. |
| GET /v1/tasks/{id} | 200 with the task |
| PATCH /v1/tasks/{id} | 200 with updated fields. Reject an empty change. |
| DELETE /v1/tasks/{id} | 204 with no body |

Use a PostgreSQL bigint identity primary key, ownerId as text from one trusted issuer, title as varchar(255), nullable description as text, a PostgreSQL enum for status and UTC timestamps. Index (ownerId, createdAt, id). Expose id, title, description, status, createdAt and updatedAt. Keep ownerId private.

ID design proposal for review: use a single generated bigint key because one database allocates all task IDs. Return IDs as decimal strings in JSON and declare them as strings in OpenAPI. Validate path IDs as canonical positive decimal strings within the signed bigint range (1 through 9223372036854775807). Never convert them through JavaScript Number or ParseIntPipe. Test out-of-range input and precision above Number.MAX_SAFE_INTEGER. Predictable IDs require the same ownership checks as UUIDs.

Trim title before validating 1–255 characters. Accept description up to 2,000 characters or null. Status defaults to todo. Allow todo, in_progress and done, including reopening. PATCH preserves omitted fields. Only description may be cleared with null. Reject extra properties, invalid task IDs, incorrect types and invalid query values with 400. Document bearer auth and errors in Swagger.

## Milestones

1. **0:00–0:35 · Boot and migrate.** Inspect available tools. Scaffold NestJS, validate configuration, configure TypeORM and PostgreSQL in Compose. Generate and review the initial SQL migration. Apply it to a clean database. Keep app startup and test bootstrap consistent.
2. **0:35–1:20 · First vertical slice.** Verify JWTs with a fixed algorithm, trusted public key, issuer, audience, required expiry and nonempty subject. Supply a local CLI helper for two short-lived identities. Keep the private key local to the helper. Demonstrate create and read. Return 401 for invalid credentials and 404 for foreign or missing tasks.
3. **1:20–2:10 · Complete the contract.** Implement scoped list, update and delete. Include ownerId in mutation predicates. Verify that Bob cannot modify Alice's task. Enable strict DTO validation, Swagger UI at /docs and safe error responses. Add basic request logging and shutdown handling.
4. **2:10–3:05 · Exercise the API.** Run HTTP tests against a separate migrated database with real signed tokens. Cover CRUD, missing and invalid credentials, foreign read/list/update/delete, owner injection, whitespace, title boundaries, invalid status, null handling, malformed IDs and pagination. Check persistence after restarting the API.
5. **3:05–3:35 · Handoff.** Write README.md with exact prerequisites, startup, migrations, token commands, Swagger URL, one example, tests and shutdown. Link the architecture note. Replace draft text with verified implementation details and actual AI usage.
6. **3:35–4:00 · Clean run.** Follow the README in an isolated Compose project. Verify build, lint, tests and a two-user smoke test. Inspect the diff for secrets and stale docs. Record anything unverified.

## Stretch work

Only after a clean run, select one improvement. Prefer a CI workflow running the verified commands. Alternatively add optimistic concurrency with a version predicate, 409 response, concurrent HTTP test and updated contract. Avoid adding infrastructure for hypothetical traffic.

## First Claude Code prompt

> Read CLAUDE.md and docs/PLAN.md. Inspect the workspace and available tools. Flag conflicts with the four-hour budget. Implement milestone 1 only. Show the generated migration, explain the index and report the checks you ran. Stop for review.
