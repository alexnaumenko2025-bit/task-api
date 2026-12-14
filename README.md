# Task API

REST API for personal tasks (NestJS, TypeORM, PostgreSQL). So far only the foundation exists: there are no endpoints yet.

Only Docker with Compose v2 is required. Make is optional.

## Run

```sh
docker compose up --build
```

This starts PostgreSQL, applies migrations and serves the API on http://127.0.0.1:3000 (every route returns 404 for now). Stop with `docker compose down`; database data is kept. To change ports or database credentials, copy `.env.example` to `.env`.

## Develop

`make dev` reloads on changes in `src/`. After changing anything else, including dependencies, restart it. `make help` lists all targets.

Without Make, start with `alias dc='docker compose -f compose.yaml -f compose.dev.yaml'`:

| Make | Docker Compose |
| --- | --- |
| `make dev` | `dc up --build` |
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

Register each generated migration in `src/database/typeorm-options.ts`.

On Linux with a user ID other than 1000, export `HOST_UID` and `HOST_GID` before the direct commands, so that written files belong to you. The Makefile does this itself.
