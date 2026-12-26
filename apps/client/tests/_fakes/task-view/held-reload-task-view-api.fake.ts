import type { TaskView } from '@run-my-day/core/task-view';

import { TaskViewApiFake } from './task-view-api.fake';

export class HeldReloadTaskViewApiFake extends TaskViewApiFake {
  private readonly held: (() => void)[] = [];
  private hasLoaded = false;

  async listTaskViews(): Promise<TaskView[]> {
    if (this.hasLoaded) {
      await new Promise<void>(resolve => this.held.push(resolve));
    }

    this.hasLoaded = true;
    return super.listTaskViews();
  }

  answer(): void {
    this.held.forEach(resolve => resolve());
  }
}
