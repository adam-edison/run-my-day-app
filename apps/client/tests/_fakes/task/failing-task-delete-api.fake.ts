import type { Task, TaskIdRequest } from '@run-my-day/core/task';
import type { DeleteTaskResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class FailingTaskDeleteApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly failure: Error;

  constructor(task: Task, failure: Error) {
    super([task]);
    this.failure = failure;
  }

  override async deleteTask(request: TaskIdRequest): Promise<DeleteTaskResult> {
    this.deletedTasks.push(request);
    throw this.failure;
  }
}
