import type { Routine } from '@run-my-day/core/routine';

import { RoutineApiFake } from './routine-api.fake';

export class FailingRoutineListApiFake extends RoutineApiFake {
  private hasFailed = false;

  override async listRoutines(): Promise<Routine[]> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw new Error('The server cannot be reached');
    }

    return super.listRoutines();
  }
}
