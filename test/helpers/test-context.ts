import type TestAgent from 'supertest/lib/agent.js';
import type { Repository } from 'typeorm';
import type { Task } from '../../src/tasks/entities/task.entity.js';

export interface TestContext {
  readonly http: TestAgent;
  readonly tasks: Repository<Task>;
}
