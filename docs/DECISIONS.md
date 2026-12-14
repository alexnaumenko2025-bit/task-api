# Decisions

Each record states the choice, the alternative and what the choice costs.

## Offset pagination

**Choice.** `limit` and `offset` with an exact `total`, ordered by the sort field and then `id`.

**Alternative.** A cursor over the sort field and `id`. Deep pages stay cheap and concurrent inserts do not shift them, but it needs a cursor per sort order and clients cannot jump to a page.

**Cost.** A deep page reads every row before it, and a full page also runs a count of all matches. Rows can repeat or be skipped between pages while tasks change.

**Revisit** when owners hold around 100,000 tasks. See [the measurements](PERFORMANCE.md).

## Concurrent edits

**Choice.** The last write wins, per field. A PATCH writes only the fields it sends, so parallel changes to different fields both survive. A delete that commits first makes a waiting update answer 404.

**Alternative.** A version check that answers 409 to a stale edit.

**Cost.** Two edits of one field silently keep the later one. This is acceptable while a task has one owner. Shared tasks would change the answer.

## Retried creates

**Choice.** `POST /api/v1/tasks` is not idempotent. A caller must not retry it blindly.

**Alternative.** An `Idempotency-Key` header, stored unique per owner with a hash of the request and an expiry time. A retry would get the first response back, and the same key with another body would be refused.

**Cost.** A create that times out may have committed, and a retry then makes a duplicate. The alternative needs a table, cleanup and race handling. Build it before Laravel retries creates.

## Time limits

**Choice.** PostgreSQL cancels an application statement after 5 s. Waiting for a connection is limited to 5 s. The readiness check also has a client-side limit of 3 s. Migrations have no statement limit.

**Alternative.** A client-side limit on task queries. TypeORM would return the timed-out connection to the pool while it is still busy.

**Cost and remaining gaps.**

- A network that goes silent can hang a task query, because only the server enforces its limit.
- A cancelled statement or an exhausted pool answers 500, not 503.
- A request has no overall deadline, and a list can run two statements.
- A slow request can outlast the 10 s that Docker waits after SIGTERM.
