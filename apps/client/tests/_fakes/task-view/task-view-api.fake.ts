import {
  type CreateTaskViewRequest,
  type DeleteTaskViewRequest,
  type ManualOrderRequest,
  type RenameTaskViewRequest,
  type TaskView,
  toOrderWithJoinedTasks,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type { TaskViewApiInterface, TaskViewSaveResult } from '@run-my-day/core/task-view-picker';

export class TaskViewApiFake implements TaskViewApiInterface {
  private readonly taskViews: TaskView[];
  private readonly routineTaskIds: string[];

  constructor(taskViews: TaskView[] = [], routineTaskIds: string[] = []) {
    this.taskViews = structuredClone(taskViews);
    this.routineTaskIds = [...routineTaskIds];
  }

  async listTaskViews(): Promise<TaskView[]> {
    return structuredClone(this.taskViews);
  }

  async listRoutineTaskIds(): Promise<string[]> {
    return [...this.routineTaskIds];
  }

  async createTaskView({
    name,
    filter,
    sorts,
    manualOrder,
  }: CreateTaskViewRequest): Promise<TaskView> {
    const number = this.taskViews.length + 1;
    const id = `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
    const createdAt = '2026-12-15T10:00:00.000Z';
    const view = { id, createdAt, name: name.trim(), manualOrder, filter, sorts };
    this.taskViews.push(structuredClone(view));
    return structuredClone(view);
  }

  async updateTaskView({ id, filter, sorts }: UpdateTaskViewRequest): Promise<TaskViewSaveResult> {
    return this.changeTaskView(id, { filter, sorts });
  }

  async renameTaskView({ id, name }: RenameTaskViewRequest): Promise<TaskViewSaveResult> {
    return this.changeTaskView(id, { name: name.trim() });
  }

  async deleteTaskView({ id }: DeleteTaskViewRequest): Promise<void> {
    const index = this.taskViews.findIndex(view => view.id === id);
    if (index !== -1) {
      this.taskViews.splice(index, 1);
    }
  }

  async saveManualOrder({ id, taskIds }: ManualOrderRequest): Promise<TaskViewSaveResult> {
    return this.changeTaskView(id, { manualOrder: taskIds });
  }

  async addToManualOrder({ id, taskIds }: ManualOrderRequest): Promise<TaskViewSaveResult> {
    const stored = this.taskViews.find(view => view.id === id);
    const manualOrder = toOrderWithJoinedTasks(stored?.manualOrder ?? [], taskIds);
    return this.changeTaskView(id, { manualOrder });
  }

  private changeTaskView(id: string, change: Partial<TaskView>): TaskViewSaveResult {
    const index = this.taskViews.findIndex(view => view.id === id);
    const stored = this.taskViews[index];

    if (stored === undefined) {
      return { type: 'missing' };
    }

    const view = { ...stored, ...change };
    this.taskViews[index] = view;
    return { type: 'saved', view: structuredClone(view) };
  }
}
