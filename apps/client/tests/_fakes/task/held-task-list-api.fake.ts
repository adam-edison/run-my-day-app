import type { Task } from '@run-my-day/core/task';

import { TaskApiFake } from './task-api.fake';

export class HeldTaskListApiFake extends TaskApiFake {
  private heldList: PromiseWithResolvers<void> | null = null;

  holdNextList(): void {
    this.heldList = Promise.withResolvers<void>();
  }

  releaseList(): void {
    this.heldList?.resolve();
    this.heldList = null;
  }

  override async listTasks(signal: AbortSignal): Promise<Task[]> {
    const listed = await super.listTasks(signal);
    const held = this.heldList;

    if (held !== null) {
      await held.promise;
    }

    return listed;
  }
}
