import type { CreateRoutineResult } from '@run-my-day/core/routine';

import { RoutineApiFake } from './routine-api.fake';

export class RefusingRoutineSaveApiFake extends RoutineApiFake {
  override async createRoutine(): Promise<CreateRoutineResult> {
    return { type: 'rejected', rejection: 'invalidName' };
  }
}
