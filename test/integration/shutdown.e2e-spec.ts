import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { describe, expect, inject, it, vi } from 'vitest';
import { createTask } from '../factories/task.factory.js';
import { useTestApp } from '../helpers/create-test-app.js';
import { TASKS } from '../helpers/expectations.js';
import { lockTask } from '../helpers/lock-task.js';
import { ALICE, bearer } from '../helpers/test-token.js';

const PORT = 3999;
const URL_BASE = `http://127.0.0.1:${PORT}`;
const TITLE = 'do-not-log-this-title';

// The built application in a process of its own, so that the signal is real.
describe('SIGTERM', () => {
  const app = useTestApp();

  it(
    'finishes the request in flight, then exits',
    { timeout: 30_000 },
    async () => {
      const { id } = await createTask(app.tasks);
      const authorization = bearer(ALICE);
      // Taken first: if it fails, no server is left running.
      const lock = await lockTask(app.tasks.manager.dataSource, id);
      const server = spawn('node', ['dist/main.js'], {
        env: {
          ...process.env,
          PORT: String(PORT),
          LOG_LEVEL: 'info',
          JWT_PUBLIC_KEY_PATH: inject('testKeys').publicKeyPath,
        },
      });
      let output = '';
      server.stdout.on('data', (chunk) => (output += String(chunk)));
      server.stderr.on('data', (chunk) => (output += String(chunk)));
      // Unlike 'exit', 'close' also means that all of the output has been read.
      const closed = once(server, 'close');

      try {
        await vi.waitFor(() => fetch(`${URL_BASE}/health`), {
          timeout: 15_000,
        });
        const response = fetch(`${URL_BASE}${TASKS}/${id}`, {
          method: 'PATCH',
          headers: { authorization, 'content-type': 'application/json' },
          body: JSON.stringify({ title: TITLE }),
        });
        await lock.waitForBlocked(1);

        server.kill('SIGTERM');
        // The listener closes first, while the request is still waiting.
        // Stays below the statement timeout that the blocked PATCH runs against.
        await vi.waitFor(
          async () => {
            await expect(fetch(`${URL_BASE}/health`)).rejects.toThrow();
          },
          { timeout: 3000 },
        );
        await lock.release();

        expect((await response).status).toBe(200);
        // Nest raises the signal again once everything is closed.
        await expect(closed).resolves.toEqual([null, 'SIGTERM']);
        await expect(app.tasks.findOneBy({ id })).resolves.toMatchObject({
          title: TITLE,
        });
        expect(output).toContain('/api/v1/tasks/:id');
        expect(output).not.toContain(TITLE);
        expect(output).not.toContain(authorization.split(' ')[1]);
      } finally {
        await lock.release();
        server.kill('SIGKILL');
      }
    },
  );
});
