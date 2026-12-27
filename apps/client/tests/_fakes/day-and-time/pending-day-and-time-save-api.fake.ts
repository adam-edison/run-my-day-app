import type { SaveDayAndTimeRequest } from '@run-my-day/core/day-and-time';
import type { SaveDayAndTimeResult } from '@run-my-day/core/day-and-time-screen';

import { DayAndTimeApiFake } from './day-and-time-api.fake';

export class PendingDayAndTimeSaveApiFake extends DayAndTimeApiFake {
  private readonly saveFinished = Promise.withResolvers<void>();

  finishSave(): void {
    this.saveFinished.resolve();
  }

  override async saveDayAndTime(request: SaveDayAndTimeRequest): Promise<SaveDayAndTimeResult> {
    await this.saveFinished.promise;
    return super.saveDayAndTime(request);
  }
}
