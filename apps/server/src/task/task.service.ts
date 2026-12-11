import type {
  CreateTaskRequest,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  TaskRepositoryInterface,
  TaskServiceInput,
  TaskServiceInterface,
} from './task.domain';

export class TaskService implements TaskServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, taskRepository }: TaskServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
  }

  createTask({ title }: CreateTaskRequest): Promise<Task> {
    return this.taskRepository.createTask({ title, userId: this.userId });
  }

  findTasks(): Promise<Task[]> {
    return this.taskRepository.findTasks(this.userId);
  }

  getTask(request: TaskIdRequest): Promise<Task> {
    return this.taskRepository.getTask(request, this.userId);
  }

  updateTask(request: UpdateTaskRequest): Promise<Task> {
    return this.taskRepository.updateTask(request, this.userId);
  }

  deleteTask(request: TaskIdRequest): Promise<void> {
    return this.taskRepository.deleteTask(request, this.userId);
  }
}
