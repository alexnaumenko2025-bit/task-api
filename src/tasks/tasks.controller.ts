import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { PaginationMetaDto } from '../common/dto/pagination-meta.dto.js';
import { ApiTaskIdParam } from './decorators/api-task-id-param.decorator.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto.js';
import { TaskListResponseDto } from './dto/task-list-response.dto.js';
import { TaskResponseDto } from './dto/task-response.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { ParseTaskIdPipe } from './pipes/parse-task-id.pipe.js';
import { TasksService } from './tasks.service.js';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ operationId: 'createTask', summary: 'Create a task' })
  @ApiCreatedResponse({ type: TaskResponseDto })
  @ApiErrorResponses(400, 401)
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    return TaskResponseDto.from(await this.tasksService.create(user.id, dto));
  }

  @Get()
  @ApiOperation({
    operationId: 'listTasks',
    summary: 'List, filter and search your tasks',
  })
  @ApiOkResponse({ type: TaskListResponseDto })
  @ApiErrorResponses(400, 401)
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListTasksQueryDto,
  ): Promise<TaskListResponseDto> {
    const [tasks, total] = await this.tasksService.findAll(user.id, query);
    return {
      data: tasks.map((task) => TaskResponseDto.from(task)),
      meta: PaginationMetaDto.from(total, query, tasks.length),
    };
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getTask', summary: 'Get a task' })
  @ApiTaskIdParam()
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiErrorResponses(400, 401, 404)
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseTaskIdPipe) id: string,
  ): Promise<TaskResponseDto> {
    return TaskResponseDto.from(await this.tasksService.findOne(user.id, id));
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateTask',
    summary: 'Change some fields of a task',
    description: 'Send at least one field. Omitted fields keep their values.',
  })
  @ApiTaskIdParam()
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiErrorResponses(400, 401, 404)
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseTaskIdPipe) id: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    return TaskResponseDto.from(
      await this.tasksService.update(user.id, id, dto),
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'deleteTask',
    summary: 'Delete a task permanently',
  })
  @ApiTaskIdParam()
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiErrorResponses(400, 401, 404)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseTaskIdPipe) id: string,
  ): Promise<void> {
    return this.tasksService.remove(user.id, id);
  }
}
