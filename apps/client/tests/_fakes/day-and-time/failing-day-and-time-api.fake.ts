import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';

import { DayAndTimeApiFake } from './day-and-time-api.fake';

export class FailingDayAndTimeApiFake extends DayAndTimeApiFake implements DayAndTimeApiInterface {
  private readonly failure: Error;
  private hasFailed = false;

  constructor(failure: Error) {
    super();
    this.failure = failure;
  }

  override async listDayAndTimeHistory(): Promise<DayAndTimeVersion[]> {
    if (!this.hasFailed) {
      this.hasFailed = true;
      throw this.failure;
    }

    return super.listDayAndTimeHistory();
  }
}
