# Task API architecture

## Service boundary

NestJS owns the task table in PostgreSQL. The API verifies RS256 signatures, issuer, audience and expiry, then uses the token subject as the owner. Reads and writes include the owner in the SQL predicate. A foreign task and a missing task both return 404. The API sends bigint IDs as strings so JavaScript preserves their precision.

## Proposed Laravel and React integration

```mermaid
flowchart LR
    R[React] -->|Session cookie| L[Laravel]
    L -->|User JWT| A[Task API]
    A -->|SQL| P[(PostgreSQL)]
```

React calls same-origin Laravel routes. Laravel checks the session and CSRF protection on writes, then signs a short-lived access token. The API holds only the public key. The local CLI simulates Laravel for the demo. React can generate types from OpenAPI and load each status column independently using the status filter and `meta.hasMore`.

Each call occupies a PHP worker. Set short timeouts and return 504 on timeout. A timed-out POST may have committed, so avoid retries until creates support idempotency keys. An expired session returns 401 to React. If the API rejects Laravel's token, log the request ID and return 502.

The API currently trusts one key. For rotation, accept both public keys before switching signers. Retire the old key once its tokens expire.

## Scaling and consistency

Start with one stateless instance. Track request latency, slow queries and pool wait time. Add replicas behind a load balancer when application capacity runs low. Cap total connections across replicas and run migrations once per release.

The owner, creation time and ID index supports the default list. If deep offsets get expensive, use a cursor over creation time and ID. Counts and page results can briefly disagree during concurrent writes. Edits use last-write-wins semantics. A version check could reject stale edits with 409 if collaborative editing is added.

## AI use

I used Claude Code in two roles. Opus reviewed the architecture and helped refine the implementation plan. Sonnet implemented the task endpoints, added tests and ran checks in Docker. For example, after review flagged a possible database disconnect during a readiness check, Sonnet switched to the pool's query method and added a regression test to verify that a failed connection is released exactly once.
