import type { CreateRoutineRequest, CreateRoutineResult } from '@run-my-day/core/routine';

import { RoutineApiFake } from './routine-api.fake';

export class PendingRoutineSaveApiFake extends RoutineApiFake {
  private readonly saveFinished = Promise.withResolvers<void>();

  finishSave(): void {
    this.saveFinished.resolve();
  }

  override async createRoutine(request: CreateRoutineRequest): Promise<CreateRoutineResult> {
    await this.saveFinished.promise;
    return super.createRoutine(request);
  }
}
