# Task API

REST API for personal tasks (NestJS, TypeORM, PostgreSQL). So far tasks can be created and read by ID; list, update and delete are not built yet.

Only Docker with Compose v2 is required. Make is optional.

## Run

```sh
docker compose up --build
```

This starts PostgreSQL, creates a development key pair if there is none, applies migrations and serves the API on http://127.0.0.1:3000. Stop with `docker compose down`; database data and keys are kept. To change ports, database credentials or token claims, copy `.env.example` to `.env`.

## Use the API

Every endpoint needs a bearer token. In production Laravel would issue it; here a helper signs one for any user ID, valid for one hour. With the API running:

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

The response is 201 with `id`, `title`, `description`, `status`, `createdAt` and `updatedAt`. Read it back with the `id` you got:

```sh
curl -i http://127.0.0.1:3000/api/v1/tasks/1 -H "Authorization: Bearer $TOKEN"
```

A token for another user (`token bob`) gets 404 for this task.

| Field | Rule |
| --- | --- |
| `title` | Required, 1–255 characters after trimming |
| `description` | Optional, up to 2,000 characters or `null` |
| `status` | Optional: `todo` (default), `in_progress` or `done` |

Invalid input and unknown properties, including `ownerId`, return 400. A missing, invalid or expired token returns 401.

The private key lives in the `task-api_jwt-private` volume, which the API does not mount. To replace the key pair, which invalidates issued tokens:

```sh
docker compose down
docker volume rm task-api_jwt-private task-api_jwt-public
docker compose up --build
```

## Develop

`make dev` reloads on changes in `src/`; rebuild (restart) after changing `scripts/`. After changing anything else, including dependencies, restart it. `make help` lists all targets.

Without Make, start with `alias dc='docker compose -f compose.yaml -f compose.dev.yaml'`:

| Make | Docker Compose |
| --- | --- |
| `make dev` | `dc up --build` |
| `make token USER=alice` | `docker compose run --rm token alice` |
| `make test` | `dc run --rm --build tools npm test` |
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
