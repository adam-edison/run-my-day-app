import type { TaskView } from '@run-my-day/core/task-view';

import { TaskViewApiFake } from './task-view-api.fake';

export class FailingOnceTaskViewApiFake extends TaskViewApiFake {
  private hasFailed = false;

  async listTaskViews(): Promise<TaskView[]> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw new Error('The server did not answer');
    }

    return super.listTaskViews();
  }
}
