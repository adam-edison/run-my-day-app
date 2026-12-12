import type { CreateTaskRequest, CreateTaskResult } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { TaskApiFake } from './task-api.fake';

export class UnconfirmedTaskSaveApiFake extends TaskApiFake implements TaskApiInterface {
  private readonly failure: Error;

  constructor(failure: Error) {
    super();
    this.failure = failure;
  }

  override async createTask(
    request: CreateTaskRequest,
    signal: AbortSignal
  ): Promise<CreateTaskResult> {
    await super.createTask(request, signal);
    throw this.failure;
  }
}
