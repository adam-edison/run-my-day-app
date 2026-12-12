import type { CreateTaskRequest, CreateTaskResult } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { TaskApiFake } from './task-api.fake';

export class PendingTaskSaveApiFake extends TaskApiFake implements TaskApiInterface {
  private readonly saveFinished = Promise.withResolvers<void>();

  finishSave(): void {
    this.saveFinished.resolve();
  }

  override async createTask(
    request: CreateTaskRequest,
    signal: AbortSignal
  ): Promise<CreateTaskResult> {
    await this.saveFinished.promise;
    return super.createTask(request, signal);
  }
}
