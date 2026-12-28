import { toFilterLabelIds, withReplacedFilterLabels } from '@run-my-day/core/label';
import type {
  CreateTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewFilter,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type { LabelServiceInterface } from '../label/label.domain';
import type {
  TaskViewRepositoryInterface,
  TaskViewServiceInput,
  TaskViewServiceInterface,
} from './task-view.domain';

export class TaskViewService implements TaskViewServiceInterface {
  private readonly taskViewRepository: TaskViewRepositoryInterface;
  private readonly labelService: LabelServiceInterface;
  private readonly userId: string;

  constructor({ signedInUser, taskViewRepository, labelService }: TaskViewServiceInput) {
    this.userId = signedInUser.id;
    this.taskViewRepository = taskViewRepository;
    this.labelService = labelService;
  }

  async createTaskView(request: CreateTaskViewRequest): Promise<TaskView> {
    const filter = await this.toKnownLabels(request.filter);
    return this.taskViewRepository.createTaskView({ ...request, filter, userId: this.userId });
  }

  findTaskViews(): Promise<TaskView[]> {
    return this.taskViewRepository.findTaskViews(this.userId);
  }

  getTaskView(request: TaskViewIdRequest): Promise<TaskView> {
    return this.taskViewRepository.getTaskView(request, this.userId);
  }

  async updateTaskView(request: UpdateTaskViewRequest): Promise<TaskView> {
    const filter = await this.toKnownLabels(request.filter);
    return this.taskViewRepository.updateTaskView({ ...request, filter }, this.userId);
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

  private async toKnownLabels(filter: TaskViewFilter): Promise<TaskViewFilter> {
    const labelIds = toFilterLabelIds(filter);
    const replacements = await this.labelService.findReplacements(labelIds);
    return withReplacedFilterLabels(filter, replacements) as TaskViewFilter;
  }
}
