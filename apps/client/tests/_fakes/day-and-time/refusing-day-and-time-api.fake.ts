import type { DayAndTimeRejection, SaveDayAndTimeRequest } from '@run-my-day/core/day-and-time';
import type {
  DayAndTimeApiInterface,
  SaveDayAndTimeResult,
} from '@run-my-day/core/day-and-time-screen';

import { DayAndTimeApiFake } from './day-and-time-api.fake';

export class RefusingDayAndTimeApiFake extends DayAndTimeApiFake implements DayAndTimeApiInterface {
  private readonly rejection: DayAndTimeRejection;

  constructor(rejection: DayAndTimeRejection) {
    super();
    this.rejection = rejection;
  }

  override async saveDayAndTime(request: SaveDayAndTimeRequest): Promise<SaveDayAndTimeResult> {
    this.savedRequests.push(request);
    return { type: 'rejected', rejection: this.rejection };
  }
}
