import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { type FindOptionsWhere, ILike, Repository } from 'typeorm';
import { escapeLikePattern } from '../common/utils/escape-like-pattern.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { ListTasksQueryDto } from './dto/list-tasks-query.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import { Task } from './entities/task.entity.js';
import { TaskStatus } from './enums/task-status.enum.js';
import type { TaskRow } from './interfaces/task-row.interface.js';
import type { PublicTask } from './types/public-task.type.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(TasksService.name);
  }

  async create(ownerId: string, dto: CreateTaskDto): Promise<Task> {
    const task = this.tasks.create({
      ownerId,
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status ?? TaskStatus.Todo,
    });

    await this.tasks.insert(task);
    this.logger.info(
      { event: 'task.created', taskId: task.id },
      'task created',
    );
    return task;
  }

  /** One page of the owner's matching tasks, and how many match in all. */
  findAll(
    ownerId: string,
    query: ListTasksQueryDto,
  ): Promise<[Task[], number]> {
    const where: FindOptionsWhere<Task> = { ownerId };
    if (query.status !== undefined) {
      where.status = query.status;
    }
    if (query.search !== undefined) {
      where.title = ILike(`%${escapeLikePattern(query.search)}%`);
    }

    return this.tasks.findAndCount({
      where,
      // id breaks ties, so that pages neither overlap nor skip rows.
      order: { [query.sortBy]: query.sortOrder, id: query.sortOrder },
      take: query.limit,
      skip: query.offset,
    });
  }

  async findOne(ownerId: string, id: string): Promise<Task> {
    const task = await this.tasks.findOneBy({ id, ownerId });
    if (!task) {
      throw new NotFoundException();
    }
    return task;
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateTaskDto,
  ): Promise<PublicTask> {
    const changes: UpdateTaskDto = {};
    if (dto.title !== undefined) changes.title = dto.title;
    if (dto.description !== undefined) changes.description = dto.description;
    if (dto.status !== undefined) changes.status = dto.status;

    const updatedFields = Object.keys(changes);
    if (updatedFields.length === 0) {
      throw new BadRequestException(
        'At least one of title, description or status is required',
      );
    }

    // One statement, so the ownership check and the write cannot diverge.
    // updatedAt is set by TypeORM. A null or undefined criterion throws.
    const result = await this.tasks.update({ id, ownerId }, changes, {
      returning: [
        'id',
        'title',
        'description',
        'status',
        'createdAt',
        'updatedAt',
      ],
    });
    const [row] = result.raw as TaskRow[];
    if (!row) {
      throw new NotFoundException();
    }

    this.logger.info(
      { event: 'task.updated', taskId: id, updatedFields },
      'task updated',
    );
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const { affected } = await this.tasks.delete({ id, ownerId });
    if (!affected) {
      throw new NotFoundException();
    }
    this.logger.info({ event: 'task.deleted', taskId: id }, 'task deleted');
  }
}
