# Task API architecture

*Design draft. Reconcile with the code before submission.*

The NestJS service owns personal tasks in PostgreSQL. TypeORM migrations version the schema. One database assigns bigint IDs, exposed as strings to preserve precision in React. Each query includes the authenticated subject from one trusted issuer. A missing task and another user's task both return 404. The first release allows last-write-wins edits. If concurrent editing becomes common, a version check can reject stale updates with 409.

## Proposed integration

```mermaid
flowchart LR
    R[React] -->|Session cookie| L[Laravel]
    L -->|Short-lived user JWT| N[NestJS Task API]
    N --> P[(PostgreSQL)]
```

Assume Laravel already manages browser sessions. React calls same-origin Laravel routes. Laravel checks the session and CSRF protection for writes, then signs a short-lived access token for the Task API using the user's stable ID as a string. The API trusts the configured public key and checks the signature, issuer, audience, expiration and subject. A local CLI simulates token issuance for reviewers.

Laravel forwards status codes. React uses the OpenAPI contract to group tasks by status and display validation errors. The service owns all task writes. Laravel never reads its tables directly. A timed-out create may have committed, so Laravel should avoid automatic retries of POST requests until the API supports idempotency keys.

## Scaling

Start with one stateless instance. Measure request latency, pool wait time and slow queries. Add replicas behind a load balancer when application capacity becomes a constraint. Budget database connections across all replicas. The owner and sort index supports the default list. If deep offsets become expensive, switch to a cursor over creation time and ID. For shared workspaces, separate task ownership from assignment and authorize access through workspace membership.

## AI use

I used OpenAI Codex to compare designs and draft the plan and architecture note. [Replace this instruction with the work Claude Code actually performed, one decision you reviewed and the checks you ran.]
