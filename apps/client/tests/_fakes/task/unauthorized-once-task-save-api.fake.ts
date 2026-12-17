import type { UpdateTaskRequest } from '@run-my-day/core/task';
import type { SaveTaskResult, TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class UnauthorizedOnceTaskSaveApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private isRefused = false;

  override async saveTask(request: UpdateTaskRequest): Promise<SaveTaskResult> {
    if (this.isRefused) {
      return super.saveTask(request);
    }

    this.isRefused = true;
    this.savedRequests.push(request);
    return { type: 'rejected', rejection: 'unauthorized' };
  }
}
