import type {
  CreateTaskViewRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type {
  TaskViewApiInterface,
  TaskViewDeleteResult,
  TaskViewSaveResult,
} from '@run-my-day/core/task-view-picker';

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

  async createTaskView({ name }: CreateTaskViewRequest): Promise<TaskView> {
    const number = this.taskViews.length + 1;
    const id = `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
    const filter = { type: 'group' as const, match: 'all' as const, conditions: [] };
    const view = {
      id,
      createdAt: '2026-12-15T10:00:00.000Z',
      name: name.trim(),
      filter,
      sorts: [],
    };
    this.taskViews.push(view);
    return structuredClone(view);
  }

  async updateTaskView({ id, filter, sorts }: UpdateTaskViewRequest): Promise<TaskViewSaveResult> {
    const index = this.taskViews.findIndex(view => view.id === id);
    const stored = this.taskViews[index];

    if (stored === undefined) {
      return { type: 'missing' };
    }

    const view = { ...stored, filter, sorts };
    this.taskViews[index] = view;
    return { type: 'saved', view: structuredClone(view) };
  }

  async renameTaskView({ id, name }: RenameTaskViewRequest): Promise<TaskViewSaveResult> {
    const index = this.taskViews.findIndex(view => view.id === id);
    const stored = this.taskViews[index];

    if (stored === undefined) {
      return { type: 'missing' };
    }

    const view = { ...stored, name: name.trim() };
    this.taskViews[index] = view;
    return { type: 'saved', view: structuredClone(view) };
  }

  async deleteTaskView({ id }: TaskViewIdRequest): Promise<TaskViewDeleteResult> {
    const index = this.taskViews.findIndex(view => view.id === id);
    if (index !== -1) {
      this.taskViews.splice(index, 1);
    }

    return { type: 'deleted' };
  }
}
