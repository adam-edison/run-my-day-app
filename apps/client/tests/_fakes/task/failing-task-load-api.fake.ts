import type { Task, TaskIdRequest } from '@run-my-day/core/task';
import type { LoadTaskResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class FailingTaskLoadApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly failure: Error;
  private hasFailed = false;

  constructor(task: Task, failure: Error) {
    super([task]);
    this.failure = failure;
  }

  override async getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw this.failure;
    }

    return super.getTask(request, signal);
  }
}
