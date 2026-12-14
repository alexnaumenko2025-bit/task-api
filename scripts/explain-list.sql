-- Query plans of GET /api/v1/tasks on seeded data. Run with `make explain`.
-- The statements have the shape TypeORM emits for TasksService.findAll (two per
-- request: a page, and a count unless a partial page already gives the total),
-- with shorter column aliases.
\pset footer off
TRUNCATE tasks RESTART IDENTITY;

-- Four measured owners among 500 others, inserted in time order, so that the
-- rows of one owner are spread over the table as they would be in use.
INSERT INTO tasks (owner_id, title, status, created_at, updated_at)
SELECT owner,
       CASE WHEN n % 10 = 0 THEN 'report ' ELSE 'note ' END || md5(owner || n),
       (ARRAY['todo', 'in_progress', 'done']::task_status[])[1 + n % 3],
       at,
       at + ((n * 7919) % 1000) * interval '1 hour'
FROM (
  SELECT owner, n,
         timestamptz '2026-01-01' + (n::float8 / size) * interval '300 days' AS at
  FROM (
    VALUES ('owner_100', 100), ('owner_1k', 1000),
           ('owner_10k', 10000), ('owner_100k', 100000)
    UNION ALL
    SELECT 'other_' || i, 400 FROM generate_series(1, 500) AS i
  ) AS owners (owner, size)
  CROSS JOIN LATERAL generate_series(1, size) AS n
) AS seed
ORDER BY at, owner;

VACUUM ANALYZE tasks;

-- Median time, buffers and plan nodes over five runs of one statement.
CREATE FUNCTION pg_temp.measure(statement text, OUT ms numeric, OUT buffers int, OUT plan text)
LANGUAGE plpgsql AS $$
DECLARE
  result json;
  node json;
  times numeric[] := '{}';
BEGIN
  FOR i IN 1..5 LOOP
    EXECUTE 'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' || statement INTO result;
    times := times || (result->0->>'Execution Time')::numeric;
  END LOOP;
  SELECT round(t, 2) INTO ms FROM unnest(times) AS t ORDER BY t OFFSET 2 LIMIT 1;
  node := result->0->'Plan';
  buffers := (node->>'Shared Hit Blocks')::int + (node->>'Shared Read Blocks')::int;
  plan := node->>'Node Type';
  WHILE node->'Plans' IS NOT NULL LOOP
    node := node->'Plans'->0;
    plan := plan || ' > ' || (node->>'Node Type');
  END LOOP;
END $$;

CREATE TEMP VIEW cases AS
SELECT size, position, name, format(statement, owner, size - 20) AS statement
FROM (
  VALUES ('owner_100', 100), ('owner_1k', 1000),
         ('owner_10k', 10000), ('owner_100k', 100000)
) AS owners (owner, size)
CROSS JOIN (
  SELECT position, name,
         CASE WHEN name LIKE 'count%%'
           THEN 'SELECT count(1) FROM tasks WHERE owner_id = %1$L' || filter
           ELSE 'SELECT id, owner_id, title, description, status, created_at, updated_at'
             || ' FROM tasks WHERE owner_id = %1$L' || filter || ' ORDER BY ' || ordering
         END AS statement
  FROM (
    VALUES
      (1, 'default page', '', 'created_at DESC, id DESC LIMIT 20'),
      (2, 'last page', '', 'created_at DESC, id DESC LIMIT 20 OFFSET %2$s'),
      (3, 'status filter', ' AND status = ''done''', 'created_at DESC, id DESC LIMIT 20'),
      (4, 'search, many hits', ' AND title ILIKE ''%%report%%''', 'created_at DESC, id DESC LIMIT 20'),
      (5, 'search, no hit', ' AND title ILIKE ''%%zzzz%%''', 'created_at DESC, id DESC LIMIT 20'),
      (6, 'sort by updatedAt', '', 'updated_at DESC, id DESC LIMIT 20'),
      (7, 'sort by title', '', 'title ASC, id ASC LIMIT 20'),
      (8, 'count', '', ''),
      (9, 'count of search', ' AND title ILIKE ''%%report%%''', '')
  ) AS shapes (position, name, filter, ordering)
) AS statements;

SELECT version();
SELECT count(*) AS rows_in_table, count(DISTINCT owner_id) AS owners FROM tasks;
SELECT size AS tasks_of_owner, name AS query, m.ms, m.buffers, m.plan
FROM cases CROSS JOIN LATERAL pg_temp.measure(statement) AS m
ORDER BY size, position;
