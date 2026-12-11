import type { Task } from '@run-my-day/core/task';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { createUnendingPromise } from '../unending-promise.fake';
import { TaskApiFake } from './task-api.fake';

export class UnendingTaskListApiFake extends TaskApiFake implements TaskApiInterface {
  override listTasks(signal: AbortSignal): Promise<Task[]> {
    this.listSignals.push(signal);
    return createUnendingPromise<Task[]>();
  }
}
