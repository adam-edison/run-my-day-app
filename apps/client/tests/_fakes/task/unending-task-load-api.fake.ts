import type { TaskIdRequest } from '@run-my-day/core/task';
import type { LoadTaskResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { createUnendingPromise } from '../unending-promise.fake';
import { TaskApiFake } from './task-api.fake';

export class UnendingTaskLoadApiFake extends TaskApiFake implements TaskEditorApiInterface {
  override getTask(_request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    this.loadSignals.push(signal);
    return createUnendingPromise<LoadTaskResult>();
  }
}
