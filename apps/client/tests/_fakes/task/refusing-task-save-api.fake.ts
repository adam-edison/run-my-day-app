import type { CreateTaskRequest } from '@run-my-day/core/task';
import type {
  CreateTaskResult,
  TaskApiInterface,
  TaskRejection,
} from '@run-my-day/core/task-screen';

import { TaskApiFake } from './task-api.fake';

export class RefusingTaskSaveApiFake extends TaskApiFake implements TaskApiInterface {
  private readonly rejection: TaskRejection;

  constructor(rejection: TaskRejection) {
    super();
    this.rejection = rejection;
  }

  override async createTask(
    _request: CreateTaskRequest,
    signal: AbortSignal
  ): Promise<CreateTaskResult> {
    this.createSignals.push(signal);
    return { type: 'rejected', rejection: this.rejection };
  }
}
