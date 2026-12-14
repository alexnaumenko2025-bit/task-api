import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../enums/task-status.enum.js';
import type { PublicTask } from '../types/public-task.type.js';

/** The public shape of a task. Fields are listed so none is exposed by accident. */
export class TaskResponseDto {
  @ApiProperty({ example: '1', description: 'bigint as a decimal string' })
  id!: string;

  @ApiProperty({ example: 'Buy milk' })
  title!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Two litres' })
  description!: string | null;

  @ApiProperty({ enum: TaskStatus, enumName: 'TaskStatus' })
  status!: TaskStatus;

  @ApiProperty({ format: 'date-time', example: '2026-01-15T10:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time', example: '2026-01-15T10:30:00.000Z' })
  updatedAt!: string;

  static from(task: PublicTask): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }
}
