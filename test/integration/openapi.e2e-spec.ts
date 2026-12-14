import { beforeEach, describe, expect, it } from 'vitest';
import type { OpenAPIObject } from '@nestjs/swagger';
import { useTestApp } from '../helpers/create-test-app.js';

const schema = (name: string) => ({ $ref: `#/components/schemas/${name}` });

describe('OpenAPI', () => {
  const app = useTestApp();
  let document: OpenAPIObject;

  beforeEach(async () => {
    const response = await app.http.get('/docs-json').expect(200);
    document = response.body as OpenAPIObject;
  });

  it('serves Swagger UI without a token', async () => {
    const response = await app.http.get('/docs').expect(200);

    expect(response.type).toBe('text/html');
    expect(response.text).toContain('swagger-ui');
  });

  it('describes exactly the task and health operations', () => {
    expect(document.openapi).toMatch(/^3\./);
    expect(document.info.title).toBe('Task API');
    expect(
      Object.fromEntries(
        Object.entries(document.paths).map(([path, item]) => [
          path,
          Object.keys(item).sort(),
        ]),
      ),
    ).toEqual({
      '/api/v1/tasks': ['get', 'post'],
      '/api/v1/tasks/{id}': ['delete', 'get', 'patch'],
      '/health': ['get'],
    });
  });

  it('requires bearer authentication on task operations only', () => {
    expect(document.components?.securitySchemes).toMatchObject({
      bearer: { type: 'http', scheme: 'bearer' },
    });
    for (const [path, item] of Object.entries(document.paths)) {
      for (const operation of Object.values(item) as { security?: object }[]) {
        expect(operation.security).toEqual(
          path === '/health' ? undefined : [{ bearer: [] }],
        );
      }
    }
  });

  it('documents task ids as strings', () => {
    expect(document.components?.schemas?.TaskResponseDto).toMatchObject({
      properties: { id: { type: 'string' } },
    });
    expect(document.paths['/api/v1/tasks/{id}']?.get?.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'id',
          in: 'path',
          schema: expect.objectContaining({ type: 'string' }),
        }),
      ]),
    );
  });

  it('documents the collection as data and meta', () => {
    expect(
      document.paths['/api/v1/tasks']?.get?.responses['200'],
    ).toMatchObject({
      content: {
        'application/json': { schema: schema('TaskListResponseDto') },
      },
    });
    expect(document.components?.schemas?.TaskListResponseDto).toMatchObject({
      properties: {
        data: { type: 'array', items: schema('TaskResponseDto') },
      },
      required: ['data', 'meta'],
    });
    expect(document.components?.schemas?.PaginationMetaDto).toMatchObject({
      required: ['total', 'limit', 'offset', 'hasMore'],
    });
  });

  // Exact matches, so that no constraint, example or nullability slips in or out.
  it('documents the POST body as closed, with a required title', () => {
    expect(document.paths['/api/v1/tasks']?.post?.requestBody).toMatchObject({
      content: { 'application/json': { schema: schema('CreateTaskDto') } },
    });
    expect(document.components?.schemas?.CreateTaskDto).toEqual({
      type: 'object',
      additionalProperties: false,
      required: ['title'],
      properties: {
        title: {
          type: 'string',
          minLength: 1,
          maxLength: 255,
          example: 'Buy milk',
        },
        description: {
          type: 'string',
          nullable: true,
          maxLength: 2000,
          example: 'Two litres',
        },
        status: {
          default: 'todo',
          allOf: [schema('TaskStatus')],
        },
      },
    });
  });

  it('documents the PATCH body as closed and not empty', () => {
    expect(
      document.paths['/api/v1/tasks/{id}']?.patch?.requestBody,
    ).toMatchObject({
      content: { 'application/json': { schema: schema('UpdateTaskDto') } },
    });
    expect(document.components?.schemas?.UpdateTaskDto).toEqual({
      type: 'object',
      additionalProperties: false,
      minProperties: 1,
      properties: {
        title: {
          type: 'string',
          minLength: 1,
          maxLength: 255,
          example: 'Buy bread',
        },
        description: {
          type: 'string',
          nullable: true,
          maxLength: 2000,
          example: null,
          description: 'null clears the description',
        },
        status: {
          example: 'done',
          allOf: [schema('TaskStatus')],
        },
      },
    });
  });

  it('documents 204 for DELETE', () => {
    expect(
      document.paths['/api/v1/tasks/{id}']?.delete?.responses,
    ).toHaveProperty('204');
  });
});
