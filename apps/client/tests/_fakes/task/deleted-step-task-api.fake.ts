import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class DeletedStepTaskApiFake extends TaskApiFake implements TaskEditorApiInterface {
  deleteStepOnOtherDevice(stepId: string): void {
    for (const task of this.savedTasks) {
      task.steps = task.steps.filter(({ id }) => id !== stepId);
    }
  }
}
