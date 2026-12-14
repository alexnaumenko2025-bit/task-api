import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import { TaskStatus } from './enums/task-status.enum.js';
import { Task } from './entities/task.entity.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
  ) {}

  async create(ownerId: string, dto: CreateTaskDto): Promise<Task> {
    const task = this.tasks.create({
      ownerId,
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status ?? TaskStatus.Todo,
    });

    await this.tasks.insert(task);
    return task;
  }

  async findOne(ownerId: string, id: string): Promise<Task> {
    const task = await this.tasks.findOneBy({ id, ownerId });
    if (!task) {
      throw new NotFoundException();
    }
    return task;
  }
}
