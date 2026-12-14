import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { TaskResponseDto } from './dto/task-response.dto.js';
import { TasksService } from './tasks.service.js';
import { ParseTaskIdPipe } from './pipes/parse-task-id.pipe.js';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    return TaskResponseDto.from(await this.tasksService.create(user.id, dto));
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseTaskIdPipe) id: string,
  ): Promise<TaskResponseDto> {
    return TaskResponseDto.from(await this.tasksService.findOne(user.id, id));
  }
}
