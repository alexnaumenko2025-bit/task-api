import { describe, expect, it } from 'vitest';
import type { Task } from '../../src/tasks/entities/task.entity.js';
import { TaskStatus } from '../../src/tasks/enums/task-status.enum.js';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { publicTask, TASKS, validationError } from '../helpers/expectations.js';
import { ALICE, bearer, BOB } from '../helpers/test-token.js';

const day = (number: number) => new Date(Date.UTC(2026, 0, number));

describe('GET /api/v1/tasks', () => {
  const app = useTestApp();

  const list = (query: Record<string, string | number> = {}, user = ALICE) =>
    app.http.get(TASKS).query(query).set('Authorization', bearer(user));

  const titles = async (query: Record<string, string | number>) => {
    const response = await list(query).expect(200);
    return (response.body.data as Task[]).map((task) => task.title);
  };

  const createTitled = async (...names: string[]) => {
    for (const title of names) {
      await createTask(app.tasks, { title });
    }
  };

  /** Equal titles and timestamps, so that only the id orders them. */
  const createTied = async (count: number) => {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const task = await createTask(app.tasks, {
        createdAt: day(1),
        updatedAt: day(1),
      });
      ids.push(task.id);
    }
    return ids;
  };

  it('returns an empty first page', async () => {
    const response = await list().expect(200);

    expect(response.body).toEqual({
      data: [],
      meta: { total: 0, limit: 20, offset: 0, hasMore: false },
    });
  });

  it('lists and counts only your own tasks', async () => {
    const own = await createTask(app.tasks, { title: 'milk' });
    await createTask(app.tasks, { title: 'milk', ownerId: BOB });
    await createTask(app.tasks, { title: 'milk', ownerId: BOB });

    const queries: Record<string, string>[] = [
      {},
      { search: 'milk' },
      { status: 'todo' },
    ];

    for (const query of queries) {
      const response = await list(query).expect(200);

      expect(response.body.data).toEqual([publicTask(own)]);
      expect(response.body.meta).toMatchObject({ total: 1, hasMore: false });
    }
    const other = await list({}, BOB).expect(200);
    expect(other.body.meta.total).toBe(2);
  });

  it('returns 20 tasks by default', async () => {
    await createTied(21);

    const response = await list().expect(200);

    expect(response.body.data).toHaveLength(20);
    expect(response.body.meta).toEqual({
      total: 21,
      limit: 20,
      offset: 0,
      hasMore: true,
    });
  });

  it('pages through tied rows without gaps or duplicates', async () => {
    const newestFirst = (await createTied(5)).reverse();
    const seen: string[] = [];

    for (const [offset, hasMore] of [
      [0, true],
      [2, true],
      [4, false],
    ] as const) {
      const response = await list({ limit: 2, offset }).expect(200);

      expect(response.body.meta).toEqual({
        total: 5,
        limit: 2,
        offset,
        hasMore,
      });
      seen.push(...(response.body.data as Task[]).map((task) => task.id));
    }

    expect(seen).toEqual(newestFirst);
  });

  it.each([
    [{ limit: 3 }, 3],
    [{ limit: 100 }, 3],
    [{ offset: 3 }, 0],
    [{ offset: Number.MAX_SAFE_INTEGER }, 0],
  ])('has nothing more after %o', async (query, returned) => {
    await createTied(3);

    const response = await list(query).expect(200);

    expect(response.body.data).toHaveLength(returned);
    expect(response.body.meta).toMatchObject({ total: 3, hasMore: false });
  });

  it.each(Object.values(TaskStatus))('filters by status %s', async (status) => {
    for (const value of Object.values(TaskStatus)) {
      await createTask(app.tasks, { title: value, status: value });
    }

    await expect(titles({ status })).resolves.toEqual([status]);
  });

  it.each([
    ['bUy', ['Buy MILK', 'buy bread']],
    ['  milk  ', ['Buy MILK']],
    ['%', ['100% sure']],
    ['_', ['a_b']],
    ['\\', ['back\\slash']],
    ["' OR 1=1 --", []],
    ['x'.repeat(255), []],
  ])('searches titles literally for %j', async (search, expected) => {
    await createTitled(
      'Buy MILK',
      'buy bread',
      '100% sure',
      '100 sure',
      'a_b',
      'axb',
      'back\\slash',
      'backslash',
    );

    const found = await titles({ search });

    expect(found.sort()).toEqual([...expected].sort());
  });

  it('does not search descriptions', async () => {
    await createTask(app.tasks, { description: 'milk' });

    await expect(titles({ search: 'milk' })).resolves.toEqual([]);
  });

  it('combines filtering, searching, sorting and paging', async () => {
    await createTitled('buy c', 'buy a', 'buy b', 'sell a');
    await createTask(app.tasks, { title: 'buy d', status: TaskStatus.Done });

    const response = await list({
      search: 'buy',
      status: 'todo',
      sortBy: 'title',
      sortOrder: 'asc',
      limit: 1,
      offset: 1,
    }).expect(200);

    expect(response.body.data).toMatchObject([{ title: 'buy b' }]);
    expect(response.body.meta).toEqual({
      total: 3,
      limit: 1,
      offset: 1,
      hasMore: true,
    });
  });

  // Each field puts the three tasks in a different order.
  it.each<[Record<string, string>, string[]]>([
    [{}, ['a', 'c', 'b']],
    [{ sortBy: 'createdAt', sortOrder: 'asc' }, ['b', 'c', 'a']],
    [{ sortBy: 'createdAt', sortOrder: 'desc' }, ['a', 'c', 'b']],
    [{ sortBy: 'updatedAt', sortOrder: 'asc' }, ['c', 'a', 'b']],
    [{ sortBy: 'updatedAt', sortOrder: 'desc' }, ['b', 'a', 'c']],
    [{ sortBy: 'title', sortOrder: 'asc' }, ['a', 'b', 'c']],
    [{ sortBy: 'title', sortOrder: 'desc' }, ['c', 'b', 'a']],
  ])('sorts by %o', async (query, expected) => {
    for (const [title, created, updated] of [
      ['b', 1, 13],
      ['c', 2, 11],
      ['a', 3, 12],
    ] as const) {
      await createTask(app.tasks, {
        title,
        createdAt: day(created),
        updatedAt: day(updated),
      });
    }

    await expect(titles(query)).resolves.toEqual(expected);
  });

  it.each(['createdAt', 'updatedAt', 'title'])(
    'breaks ties on %s by id, in the same direction',
    async (sortBy) => {
      const ids = await createTied(3);

      for (const [sortOrder, expected] of [
        ['asc', ids],
        ['desc', [...ids].reverse()],
      ] as const) {
        const response = await list({ sortBy, sortOrder }).expect(200);

        expect((response.body.data as Task[]).map((task) => task.id)).toEqual(
          expected,
        );
      }
    },
  );

  it.each([
    'limit=0',
    'limit=101',
    'limit=-1',
    'limit=1.5',
    'limit=1e1',
    'limit=abc',
    'limit=',
    'limit=1&limit=2',
    'offset=-1',
    'offset=a',
    'offset=9007199254740992',
    'search=',
    'search=%20%20',
    `search=${'x'.repeat(256)}`,
    'search=a&search=b',
    'search[a]=1',
    'search=%00',
    'status=',
    'status=blocked',
    'status=todo&status=done',
    'status[]=todo',
    'sortBy=id',
    'sortBy=ownerId',
    'sortBy=created_at',
    'sortBy=title;DROP',
    'sortOrder=DESC',
    'sortOrder=up',
    'ownerId=bob',
    'page=1',
    '__proto__=1',
    'constructor=1',
    'toString=1',
  ])('rejects ?%s', async (query) => {
    const response = await app.http
      .get(`${TASKS}?${query}`)
      .set('Authorization', bearer(ALICE));

    expect(response.status).toBe(400);
    expect(response.body).toEqual(validationError(response));
  });
});
