# Task API architecture

## Service boundary

The NestJS Task API owns its PostgreSQL schema, data and migrations. It verifies RS256 signatures, issuer, audience and expiry, then uses the token subject as the owner. Reads and writes include the owner in the SQL predicate. A foreign task and a missing task both return 404. Bigint IDs are strings so JavaScript preserves their precision.

## Proposed Laravel and React integration

```mermaid
flowchart LR
    R[React] -->|Session cookie| L[Laravel]
    L -->|User JWT| A[Task API]
    A -->|SQL| P[(PostgreSQL)]
```

React calls same-origin Laravel routes. Laravel checks the session and, on writes, CSRF protection, then signs a short-lived access token. It accesses tasks exclusively through the Task API, which holds only the public key. A local CLI simulates Laravel for the demo. React can generate types from OpenAPI and load each status column with the status filter and `meta.hasMore`.

Each call occupies a PHP worker. Set short timeouts and return 504 on timeout. A timed-out POST may have committed, so avoid retries until creates support idempotency keys. An expired session returns 401 to React. If the API rejects Laravel's token, log the request ID and return 502.

The API currently trusts one key. For rotation, accept both public keys before switching signers, then retire the old key once its tokens expire.

## Scaling and consistency

In production, start with one stateless instance. Track request latency, slow queries and pool wait time. Add replicas behind a load balancer when needed, cap total database connections and run migrations once per release.

A B-tree index on owner, creation time and ID supports the default list order. If deep offsets get expensive, use a cursor over creation time and ID. If title substring search gets expensive, measure with `EXPLAIN ANALYZE` and evaluate a `pg_trgm` GIN index. Counts and page results can briefly disagree during concurrent writes. Edits are last-write-wins. A version check could reject stale edits with 409 if collaborative editing is added.

## AI use

I used Claude Code as the primary implementation agent and Codex for architecture discussions, independent code review and verification. I chose the stack, ownership model and Docker-first workflow, set milestones with explicit acceptance criteria and reviewed each result before proceeding. Reviews uncovered issues with database connections, input validation and API readiness in CI. For example, a database disconnect during a readiness check could crash the process. The fix has a regression test. I verified the final implementation with isolated PostgreSQL integration tests, Docker checks and GitHub Actions.
