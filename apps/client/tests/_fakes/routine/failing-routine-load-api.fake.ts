import type { LoadRoutineResult } from '@run-my-day/core/routine-editor';
import type { RoutineIdRequest } from '@run-my-day/core/routine';

import { RoutineApiFake } from './routine-api.fake';

export class FailingRoutineLoadApiFake extends RoutineApiFake {
  private hasFailed = false;

  override async getRoutine(request: RoutineIdRequest): Promise<LoadRoutineResult> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw new Error('The server cannot be reached');
    }

    return super.getRoutine(request);
  }
}
