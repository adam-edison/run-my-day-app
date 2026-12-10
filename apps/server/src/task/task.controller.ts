import type { CreateTaskRequest, Task } from '@run-my-day/core/task';

import type { TaskControllerInput, TaskServiceInterface } from './task.domain';

export class TaskController implements TaskServiceInterface {
  private readonly taskService: TaskServiceInterface;

  constructor({ taskService }: TaskControllerInput) {
    this.taskService = taskService;
  }

  createTask(request: CreateTaskRequest): Promise<Task> {
    return this.taskService.createTask(request);
  }

  findTasks(): Promise<Task[]> {
    return this.taskService.findTasks();
  }
}
