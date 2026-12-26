import type { CreateRoutineRequest, CreateRoutineResult } from '@run-my-day/core/routine';

import { RoutineApiFake } from './routine-api.fake';

export class UnconfirmedRoutineSaveApiFake extends RoutineApiFake {
  override async createRoutine(request: CreateRoutineRequest): Promise<CreateRoutineResult> {
    await super.createRoutine(request);
    throw new Error('Request failed');
  }
}
