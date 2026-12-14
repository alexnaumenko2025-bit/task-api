# Task API

REST API for personal tasks (NestJS, TypeORM, PostgreSQL): create, list, search, read, update and delete.

Only Docker with Compose v2 is required. Make is optional.

## Run

```sh
docker compose up --build
```

This starts PostgreSQL, creates a development key pair if there is none, applies migrations and serves the API on http://127.0.0.1:3000. Stop with `docker compose down`; database data and keys are kept. To change ports, database credentials or token claims, copy `.env.example` to `.env`.

## Use the API

Every task endpoint needs a bearer token. In production Laravel would issue it; here a helper signs one for any user ID, valid for one hour. With the API running:

```sh
TOKEN=$(docker compose run --rm -T token alice)
```

`make token USER=alice` prints the same. Create a task:

```sh
curl -i http://127.0.0.1:3000/api/v1/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Buy milk","description":"Two litres"}'
```

The response is 201 with `id`, `title`, `description`, `status`, `createdAt` and `updatedAt`. Set `TASK_ID` to the returned `id`, replacing `42`:

```sh
TASK_ID=42
```

Read the task back:

```sh
curl -i "http://127.0.0.1:3000/api/v1/tasks/$TASK_ID" -H "Authorization: Bearer $TOKEN"
```

A token for another user (`token bob`) gets 404 for this task.

List your tasks, then filter, search, sort and page. All parameters are optional and combine:

```sh
curl "http://127.0.0.1:3000/api/v1/tasks" -H "Authorization: Bearer $TOKEN"
```

```sh
curl "http://127.0.0.1:3000/api/v1/tasks?status=todo" -H "Authorization: Bearer $TOKEN"
```

```sh
curl "http://127.0.0.1:3000/api/v1/tasks?search=milk" -H "Authorization: Bearer $TOKEN"
```

```sh
curl "http://127.0.0.1:3000/api/v1/tasks?sortBy=title&sortOrder=asc&limit=10&offset=10" -H "Authorization: Bearer $TOKEN"
```

A list response, where `total` counts every match before paging:

```json
{
  "data": [
    {
      "id": "42",
      "title": "Buy milk",
      "description": "Two litres",
      "status": "todo",
      "createdAt": "2026-01-15T10:30:00.000Z",
      "updatedAt": "2026-01-15T10:30:00.000Z"
    }
  ],
  "meta": { "total": 1, "limit": 20, "offset": 0, "hasMore": false }
}
```

| Parameter | Rule |
| --- | --- |
| `search` | 1–255 characters after trimming: a case-insensitive part of the title, matched literally |
| `status` | `todo`, `in_progress` or `done` |
| `sortBy` | `createdAt` (default), `updatedAt` or `title` |
| `sortOrder` | `desc` (default) or `asc`; ties are ordered by `id` in the same direction |
| `limit` | 1–100, default 20 |
| `offset` | 0 or more, default 0 |

Change some fields (omitted ones stay; `"description": null` clears it), then delete the task, which is permanent and returns 204:

```sh
curl -i -X PATCH "http://127.0.0.1:3000/api/v1/tasks/$TASK_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"status":"done"}'
```

```sh
curl -i -X DELETE "http://127.0.0.1:3000/api/v1/tasks/$TASK_ID" -H "Authorization: Bearer $TOKEN"
```

| Field | Rule |
| --- | --- |
| `title` | Required, 1–255 characters after trimming |
| `description` | Optional, up to 2,000 characters or `null` |
| `status` | Optional: `todo` (default), `in_progress` or `done` |

Invalid input and unknown properties or query parameters, including `ownerId`, return 400. A missing, invalid or expired token returns 401. Every response has an `X-Request-ID` header, and error bodies repeat it as `requestId`.

## Swagger, health and logs

Swagger UI is at http://127.0.0.1:3000/docs (OpenAPI JSON at `/docs-json`). Press **Authorize**, paste the token without the `Bearer` prefix, then use **Try it out**.

`GET http://127.0.0.1:3000/health` needs no token. It returns 200 when the database answers and 503 otherwise; Compose uses it as the API healthcheck.

```sh
docker compose logs -f api
```

Logs are JSON lines (readable text under `make dev`). Set `LOG_LEVEL` in `.env` to change verbosity. Successful health checks are not logged.

The private key lives in the `task-api_jwt-private` volume, which the API does not mount. To replace the key pair, which invalidates issued tokens:

```sh
docker compose down
docker volume rm task-api_jwt-private task-api_jwt-public
docker compose up --build
```

## Testing

```sh
make test              # unit and integration tests
make test-unit         # unit tests only, no database
make test-integration  # integration tests only
```

Without Make:

```sh
docker compose run --rm --build test
```

```sh
docker compose run --rm --build --no-deps test npm run test:unit
```

```sh
docker compose run --rm --build test npm run test:integration
```

The Make targets remove their test containers afterwards, on success and failure. A direct run leaves the test database running; remove it with:

```sh
docker compose rm --stop --force db-test
```

Integration tests send HTTP requests to the real application (`test/`), backed by a throwaway PostgreSQL 17 (`db-test`): its own database and credentials, in-memory storage, no published port and no access to development data or keys. The application is built and the real migrations are applied once per run. The task table is emptied before each test, only after the settings and the server both confirm that this is `task_api_test`. Each run signs RS256 tokens with a fresh key pair and verifies them through the normal guard.

## Develop

`make dev` reloads on changes in `src/`; rebuild (restart) after changing `scripts/`. After changing anything else, including dependencies, restart it. `make help` lists all targets. Test commands are under [Testing](#testing).

Without Make, start with `alias dc='docker compose -f compose.yaml -f compose.dev.yaml'`:

| Make | Docker Compose |
| --- | --- |
| `make dev` | `dc up --build` |
| `make token USER=alice` | `docker compose run --rm token alice` |
| `make lint` | `dc run --rm --build tools npm run lint` |
| `make format` | `dc run --rm --build tools npm run format` |
| `make install PKG=name` | `dc run --rm --build deps npm install --package-lock-only name`, then `dc build api` |
| `make migrate` | `dc run --rm --build migrate` |
| `make migration NAME=AddPriority` | `dc run --rm --build migrate npm run migration:generate -- src/database/migrations/AddPriority` |
| `make revert` | `dc run --rm --build migrate sh -c 'npm run build && npm run migration:revert'` |
| `make shell` | `dc run --rm --build tools sh` |
| `make logs` | `dc logs -f` |
| `make down` | `dc down` |

Review generated migrations in `src/database/migrations/`. The migration CLI discovers compiled files in `dist/database/migrations/` after the build.

On Linux with a user ID other than 1000, export `HOST_UID` and `HOST_GID` before the direct commands, so that written files belong to you. The Makefile does this itself.
