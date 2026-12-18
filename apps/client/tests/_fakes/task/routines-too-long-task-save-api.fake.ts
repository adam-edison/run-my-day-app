import type { Task, UpdateTaskRequest } from '@run-my-day/core/task';
import type { SaveTaskResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class RoutinesTooLongTaskSaveApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly routineNames: string[];

  constructor(task: Task, routineNames: string[]) {
    super([task]);
    this.routineNames = routineNames;
  }

  override async saveTask(request: UpdateTaskRequest): Promise<SaveTaskResult> {
    this.savedRequests.push(request);
    return { type: 'routinesTooLong', routineNames: this.routineNames };
  }
}
