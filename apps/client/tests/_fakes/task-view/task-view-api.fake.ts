import type { TaskView } from '@run-my-day/core/task-view';
import type { TaskViewApiInterface } from '@run-my-day/core/task-view-picker';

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
}
