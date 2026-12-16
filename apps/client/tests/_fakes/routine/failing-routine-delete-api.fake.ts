import type { RoutineIdRequest } from '@run-my-day/core/routine';
import type { DeleteRoutineResult } from '@run-my-day/core/routine-editor';

import { RoutineApiFake } from './routine-api.fake';

export class FailingRoutineDeleteApiFake extends RoutineApiFake {
  override async deleteRoutine(request: RoutineIdRequest): Promise<DeleteRoutineResult> {
    this.deletedRequests.push(request);
    throw new TypeError('Failed to fetch');
  }
}
