# List query performance

`make explain` seeds a throwaway database with 311,100 tasks of 504 owners and runs `EXPLAIN (ANALYZE, BUFFERS)` on the statements behind `GET /api/v1/tasks`. See [the script](../scripts/explain-list.sql).

## Results

Median execution time in milliseconds over five runs, by the number of tasks of the listed owner. PostgreSQL 17 in Docker on an arm64 laptop, one client, warm cache. Treat the times as indicative. Network and application time are not included. A list request runs the page query, and runs the count only if the page is full, or empty past offset 0.

| Query | 100 | 1,000 | 10,000 | 100,000 |
| --- | ---: | ---: | ---: | ---: |
| Default page | 0.01 | 0.01 | 0.01 | 0.01 |
| Last page | 0.03 | 0.57 | 4.04 | 11 to 40 |
| Status filter | 0.03 | 0.02 | 0.02 | 0.02 |
| Search, many hits | 0.07 | 0.14 | 0.12 | 0.11 |
| Search, no hit | 0.09 | 0.89 | 7.62 | 73.41 |
| Sort by `updatedAt` | 0.05 | 0.48 | 2.72 | 20.21 |
| Sort by `title` | 0.08 | 0.61 | 4.01 | 22.55 |
| Count | 0.02 | 0.13 | 1.14 | 12.16 |
| Count of search | 0.09 | 0.93 | 7.17 | 69.12 |

At 100,000 tasks the plan of the last page differs between runs, from an index scan to a read of the whole table, because the planner's statistics are a random sample. The plans up to 10,000 tasks stayed the same over repeated runs.

## Conclusion

The indexes stay as they are. An index is worth its write and storage cost here once a list query takes over 50 ms for an owner with 10,000 tasks. The slowest one takes under 8 ms.

The index on `(owner_id, created_at, id)` serves the default order. Other sorts and a search without hits read all rows of the owner, so their time grows with that number. At 100,000 tasks the planner reads the whole table for those sorts, the search without hits and the count of a search. Apart from the last page, which varies, the other queries still use the index. If owners get that large, measure these again: indexes for the other sort orders, `pg_trgm` for search and a cursor for deep pages.
