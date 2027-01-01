import type { TaskEditorApiInterface } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class DeletedTaskApiFake extends TaskApiFake implements TaskEditorApiInterface {
  deleteOnOtherDevice(): void {
    this.savedTasks.length = 0;
  }
}
