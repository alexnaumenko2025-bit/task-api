import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateTaskDto } from './update-task.dto.js';

const invalidProperties = (body: Record<string, unknown>) =>
  validateSync(plainToInstance(UpdateTaskDto, body)).map(
    (error) => error.property,
  );

// Field rules only. Every field may be omitted here; TasksService is what
// rejects a PATCH body with no fields at all.
describe('UpdateTaskDto field validation', () => {
  it('leaves an empty body for TasksService to reject', () => {
    expect(invalidProperties({})).toEqual([]);
  });

  it.each([
    [{ title: ' Buy bread ' }],
    [{ description: null }],
    [{ status: 'todo' }],
  ])('accepts %j', (body) => {
    expect(invalidProperties(body)).toEqual([]);
  });

  it.each([
    ['title', null],
    ['title', '   '],
    ['title', 1],
    ['status', null],
    ['status', 'archived'],
    ['description', 'a\u0000'],
  ])('rejects %s=%j', (property, value) => {
    expect(invalidProperties({ [property]: value })).toEqual([property]);
  });
});
