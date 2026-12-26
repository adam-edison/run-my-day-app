import type {
  CreateTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type {
  TaskViewRepositoryInterface,
  TaskViewServiceInput,
  TaskViewServiceInterface,
} from './task-view.domain';

export class TaskViewService implements TaskViewServiceInterface {
  private readonly taskViewRepository: TaskViewRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, taskViewRepository }: TaskViewServiceInput) {
    this.userId = signedInUser.id;
    this.taskViewRepository = taskViewRepository;
  }

  createTaskView(request: CreateTaskViewRequest): Promise<TaskView> {
    return this.taskViewRepository.createTaskView({ ...request, userId: this.userId });
  }

  findTaskViews(): Promise<TaskView[]> {
    return this.taskViewRepository.findTaskViews(this.userId);
  }

  getTaskView(request: TaskViewIdRequest): Promise<TaskView> {
    return this.taskViewRepository.getTaskView(request, this.userId);
  }

  updateTaskView(request: UpdateTaskViewRequest): Promise<TaskView> {
    return this.taskViewRepository.updateTaskView(request, this.userId);
  }

  renameTaskView(request: RenameTaskViewRequest): Promise<TaskView> {
    return this.taskViewRepository.renameTaskView(request, this.userId);
  }

  deleteTaskView(request: TaskViewIdRequest): Promise<void> {
    return this.taskViewRepository.deleteTaskView(request, this.userId);
  }

  saveManualOrder(request: ManualOrderRequest): Promise<TaskView> {
    return this.taskViewRepository.saveManualOrder(request, this.userId);
  }

  addToManualOrder(request: ManualOrderRequest): Promise<TaskView> {
    return this.taskViewRepository.addToManualOrder(request, this.userId);
  }
}
