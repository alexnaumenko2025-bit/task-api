# Delivery plan

The four-hour estimate guided scope. The time boxes below are planning estimates, not measured development time. Containerizing the development tools moved earlier to keep the environment reproducible.

| Stage | Estimate | Acceptance check |
| --- | ---: | --- |
| Service and schema | 50 min | Start NestJS, apply and revert the TypeORM migration on an empty database, then check for schema drift. |
| Docker workflow | 35 min | Start from a clean checkout without local Node.js. Restart and confirm data persists. |
| Identity and ownership | 45 min | Alice can read her task. Bob receives 404 for the same ID. |
| API contract | 45 min | Exercise search, ordering, pagination, partial updates and permanent deletion through the documented API. |
| Automated verification | 55 min | Run unit and HTTP tests in isolation twice. Check that development data and signing keys remain untouched. |
| Handoff | 45 min | Follow the README in a fresh checkout. Verify CI, the OpenAPI contract and the one-page architecture note. |

The revised estimate totals 4 h 35 min. Personal tasks are the boundary of the exercise. Accounts, team roles, a React UI and a deployed Laravel integration are outside the implementation.

## Review checklist

- **Authentication.** Reject missing, expired or incorrectly signed tokens and unexpected issuer or audience claims. Derive ownership from the verified subject.
- **Validation.** Reject unknown fields and an empty PATCH. Only the description can be cleared with null. Preserve decimal IDs larger than JavaScript's safe integer range.
- **Isolation.** Check reads, writes, deletes and filtered counts with two users. Confirm the original row survives rejected writes.
- **Pagination.** Verify literal title search, deterministic ordering for ties, empty results and offsets past the final page.
- **Operations.** Verify readiness after a database restart. Correlate logs by request ID and check that tokens and task contents stay out of logs.

## Hardening

Follow-up work after the first delivery.

| Area | Acceptance check |
| --- | --- |
| Safety by default | Routes require a token unless marked public. A blocked statement is cancelled and the next request succeeds. |
| Concurrency | Overlapping updates and deletes of one task have tested, documented outcomes. |
| Shutdown | A request in flight when SIGTERM arrives still completes. |
| Performance | `make explain` records list query plans at several task counts per owner. Indexes change only if the measurements justify it. |
| Decisions | Pagination, concurrent edits, retried creates and time limits are recorded with their costs. |
| Delivery | CI pins actions by commit SHA and audits production dependencies. Dependabot proposes updates. |

Deployment tooling, alerting, tracing and signing key rotation stay outside this work.
