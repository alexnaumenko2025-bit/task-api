import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource, type Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { Task } from '../../src/tasks/entities/task.entity.js';
import './provided-context.js';
import type { TestContext } from './test-context.js';
import { resetTasks } from './test-database.js';

/** The production module and configuration, without a listening port. */
export async function createTestApp(
  controllers: Type[] = [],
): Promise<INestApplication> {
  process.env.JWT_PUBLIC_KEY_PATH = inject('testKeys').publicKeyPath;

  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers,
  }).compile();
  const app = module.createNestApplication({ bufferLogs: true });
  configureApp(app);
  await app.init();
  return app;
}

/**
 * One application per test file and an empty task table before each test.
 * The members are set once the hooks have run, so read them inside tests.
 */
export function useTestApp(): TestContext {
  let app: INestApplication | undefined;

  const running = () => {
    if (!app) throw new Error('The test application is not running');
    return app;
  };
  const context: TestContext = {
    get http() {
      return request(running().getHttpServer());
    },
    get tasks() {
      return running().get<Repository<Task>>(getRepositoryToken(Task));
    },
  };

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetTasks(running().get(DataSource));
  });
  afterAll(async () => {
    await app?.close();
  });

  return context;
}
