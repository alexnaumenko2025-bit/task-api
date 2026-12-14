# Task API

[![CI](https://github.com/alexnaumenko2025-bit/task-api/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alexnaumenko2025-bit/task-api/actions/workflows/ci.yml)

A NestJS REST service for personal tasks. Each user can create, search, update and permanently delete their own tasks. PostgreSQL stores the data and TypeORM manages schema migrations.

[Architecture and AI use](docs/ARCHITECTURE.md) · [One-page PDF](docs/ARCHITECTURE.pdf) · [Decisions](docs/DECISIONS.md) · [Performance](docs/PERFORMANCE.md) · [Delivery plan](docs/PLAN.md)

## Run locally

From the repository root, run the following command with Docker and Compose v2 installed. The default setup needs ports 3000 and 5432 free. No local Node.js, database or environment file is required.

```sh
docker compose up --build
```

Compose starts PostgreSQL, applies migrations and creates local signing keys on first use. When [readiness](http://127.0.0.1:3000/health) returns `{"status":"ok"}`, open [Swagger UI](http://127.0.0.1:3000/docs) or the [OpenAPI document](http://127.0.0.1:3000/docs-json).

## API overview

| Method | Path | Description | Auth |
| --- | --- | --- | --- |
| POST | `/api/v1/tasks` | Create a task | Bearer JWT |
| GET | `/api/v1/tasks` | List, filter and search your tasks | Bearer JWT |
| GET | `/api/v1/tasks/{id}` | Get one task | Bearer JWT |
| PATCH | `/api/v1/tasks/{id}` | Change some fields of a task | Bearer JWT |
| DELETE | `/api/v1/tasks/{id}` | Delete a task permanently | Bearer JWT |
| GET | `/health` | Check readiness | None |
| GET | `/docs` | Browse Swagger UI | None |
| GET | `/docs-json` | Get the OpenAPI document | None |

## Try two users

In a second terminal in the same directory, issue a one-hour token for Alice. This local helper can impersonate any test user. Keep it out of production.

```sh
docker compose run --rm -T token alice
```

In Swagger UI, choose **Authorize**, paste the token without the `Bearer` prefix and select **Try it out** on a task operation.

1. Send `POST /api/v1/tasks` with `{"title":"Review release notes"}`. Copy the string `id` from the 201 response.
2. Use that ID in `PATCH /api/v1/tasks/{id}` with `{"status":"in_progress"}`. Omitted fields keep their values. Sending `{"description":null}` clears the description.
3. List tasks with `GET /api/v1/tasks?search=release&status=in_progress`. The response contains `data` and `meta` with the filtered total, limit, offset and `hasMore`.
4. Run `docker compose run --rm -T token bob` and switch tokens in Swagger. Reading Alice's ID returns 404, just like a missing task.
5. Switch back to Alice. Delete the task with `DELETE /api/v1/tasks/{id}`. The first call returns 204 and a repeat returns 404.

For a terminal-only check, run this in a POSIX shell with curl.

```sh
TOKEN=$(docker compose run --rm -T token alice)
API=http://127.0.0.1:3000/api/v1/tasks
curl -i "$API" -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"title":"Review release notes"}'
curl -i "$API?search=release&sortBy=title&sortOrder=asc&limit=10&offset=0" \
  -H "Authorization: Bearer $TOKEN"
```

## Tests and development

Run the checks from a clean checkout with Docker Compose. The API does not need to be running.

```sh
docker compose run --rm --build test
```

With Make installed, `make test` runs both suites. Use `make test-unit` for unit tests without a database or `make test-integration` for HTTP tests with Supertest, signed JWTs and an isolated PostgreSQL database. Each integration run generates its own RSA keys and applies the compiled migrations. PostgreSQL stores test data in memory. Before each TRUNCATE, the test helper checks the database name and user on the same connection.

For parallel runs, use Make. Each invocation gets its own Compose project and cleans it up on exit. Direct Compose runs in the same project share a test database. After a direct Compose run, `docker compose --profile test rm -sf db-test` stops and removes only the test database container.

GitHub Actions audits production dependencies and runs the build, lint and both suites on pushes to `main` and pull requests targeting it. The last check starts the packaged API and verifies readiness and the OpenAPI paths.

| Task | Command |
| --- | --- |
| Start development with reload | `make dev` |
| Check formatting, types and lint | `make lint` |
| Generate a migration for review | `make migration NAME=AddPriority` |
| Apply migrations | `make migrate` |
| Measure the list queries | `make explain` |
| Audit production dependencies | `make audit` |
| Check request IDs in logs | `docker compose logs -f api` |
| Stop the app and preserve data and keys | `docker compose down` |

For port conflicts, copy `.env.example` to `.env` and change `PORT` or `POSTGRES_PORT`. Use the new API port in the links above. For an unexpected error, match the response's `X-Request-ID` with `requestId` in the logs.
