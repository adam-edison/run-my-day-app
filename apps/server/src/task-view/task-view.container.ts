import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { TaskViewController } from './task-view.controller';
import type { TaskViewRepositoryInterface, TaskViewServiceInterface } from './task-view.domain';
import { TaskViewRepository } from './task-view.repository';
import { TaskViewService } from './task-view.service';

export interface TaskViewServices {
  taskViewController: TaskViewController;
  taskViewService: TaskViewServiceInterface;
  taskViewRepository: TaskViewRepositoryInterface;
}

export function addTaskViewServices(container: AppContainer): void {
  container.register({
    taskViewController: asClass(TaskViewController).singleton(),
    taskViewService: asClass(TaskViewService).scoped(),
    taskViewRepository: asClass(TaskViewRepository).scoped(),
  });
}
