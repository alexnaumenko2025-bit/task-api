# Task API architecture

*Design draft. Built so far: the schema, JWT verification, task CRUD with search, sorting and pagination, OpenAPI, a health check, structured logs, a local token helper and HTTP integration tests against PostgreSQL. The Laravel and React integration below is proposed, not built. Reconcile with the code before submission.*

The NestJS service owns personal tasks in PostgreSQL. TypeORM migrations version the schema and are discovered automatically. The API is served under `/api/v1`. Code is grouped by feature (auth, tasks), with reusable validation in `common` and cross-cutting code in `infrastructure`. One database assigns bigint IDs, exposed as strings to preserve precision in React. Each query includes the authenticated subject from one trusted issuer. A missing task and another user's task both return 404. Updates and deletes are single statements filtered by ID and owner; deletion is permanent. Lists return the total and use offset pagination; title search is an unindexed ILIKE within one owner's rows. Server errors return only the status text and are logged without messages, queries or parameters. Pino logs carry a server-generated request ID, also returned to the client. /health checks the database with its own limits: PostgreSQL cancels the statement after 2 seconds and the client gives up after 3. Waiting for a pool connection is limited by the shared 5-second connection timeout, so a failing check can take about 8 seconds, within the 10 seconds Compose waits. Other queries have no execution timeout. The first release allows last-write-wins edits. If concurrent editing becomes common, a version check can reject stale updates with 409.

## Proposed integration

```mermaid
flowchart LR
    R[React] -->|Session cookie| L[Laravel]
    L -->|Short-lived user JWT| N[NestJS Task API]
    N --> P[(PostgreSQL)]
```

Assume Laravel already manages browser sessions. React calls same-origin Laravel routes. Laravel checks the session and CSRF protection, then signs a short-lived RS256 token with the user's stable ID as a string subject. The API holds only the public key and checks signature, issuer, audience, expiration and subject. A local CLI simulates token issuance with a generated development key; the API mounts only the public half.

**Two kinds of 401.** An expired Laravel session returns 401 to React, which asks the user to sign in. A 401 from the Task API means Laravel sent a bad token, through a wrong key, audience or clock. The user's session is still valid, so Laravel logs the fault, alerts and returns 502. It forwards 400 and 404 unchanged.

**Timeouts.** Laravel sets short connect and total timeouts and returns 504 when they expire. It may retry GET once. It does not retry POST, because a timed-out create may have committed. Idempotency keys would make that safe.

**Key rotation.** Tokens carry a key ID. The API first trusts both the old and new public keys, Laravel then switches signing, and the old key is removed after the longest token lifetime. The first release supports one key, so rotation needs a brief coordinated deployment.

**PHP worker cost.** Each proxied call holds a PHP-FPM worker while it waits, so a slow Task API can exhaust the monolith's pool. Timeouts bound this. If proxy traffic becomes significant, React can call the API directly with a short-lived token, at the cost of CORS and token handling in the browser.

The service owns all task writes, and Laravel never reads its tables. React uses the OpenAPI contract, displays validation errors and loads further pages while meta.hasMore is true.

## Scaling

Start with one stateless instance. Measure latency, pool wait time and slow queries. Add replicas behind a load balancer when application capacity becomes a constraint, and budget database connections across them. Run migrations once per release, before replicas start. The owner and sort index supports the default list. If deep offsets become expensive, switch to a cursor over creation time and ID. Shared workspaces would separate ownership from assignment and authorize through membership.

## AI use

I used Codex to compare database designs and review the code. Claude Code set up NestJS, generated the TypeORM migration, implemented authentication, the task endpoints, logging, OpenAPI and the health check, and wrote the unit and integration tests. Codex independently ran the milestone 1 build, lint and 11 configuration tests.
