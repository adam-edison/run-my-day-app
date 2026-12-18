import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { TaskCommentController } from './task-comment.controller';
import type {
  TaskCommentRepositoryInterface,
  TaskCommentServiceInterface,
} from './task-comment.domain';
import { TaskCommentRepository } from './task-comment.repository';
import { TaskCommentService } from './task-comment.service';

export interface TaskCommentServices {
  taskCommentController: TaskCommentController;
  taskCommentService: TaskCommentServiceInterface;
  taskCommentRepository: TaskCommentRepositoryInterface;
}

export function addTaskCommentServices(container: AppContainer): void {
  container.register({
    taskCommentController: asClass(TaskCommentController).singleton(),
    taskCommentService: asClass(TaskCommentService).scoped(),
    taskCommentRepository: asClass(TaskCommentRepository).scoped(),
  });
}
