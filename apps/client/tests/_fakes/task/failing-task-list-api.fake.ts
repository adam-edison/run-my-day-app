import type { Task } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { TaskApiFake } from './task-api.fake';

export class FailingTaskListApiFake extends TaskApiFake implements TaskApiInterface {
  private readonly failure: Error;

  constructor(failure: Error) {
    super();
    this.failure = failure;
  }

  override async listTasks(signal: AbortSignal): Promise<Task[]> {
    if (this.listSignals.length === 0) {
      this.listSignals.push(signal);
      throw this.failure;
    }

    return super.listTasks(signal);
  }
}
