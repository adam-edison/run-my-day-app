import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';

import type {
  DayAndTimeRepositoryInterface,
  NewDayAndTimeVersion,
} from '../../../src/day-and-time/day-and-time.domain';

export class DayAndTimeRepositoryFake implements DayAndTimeRepositoryInterface {
  private readonly historyByUser = new Map<string, DayAndTimeVersion[]>();

  async addVersion({ userId, ...version }: NewDayAndTimeVersion): Promise<DayAndTimeVersion> {
    const history = this.historyByUser.get(userId) ?? [];
    this.historyByUser.set(userId, [...history, version]);
    return { ...version };
  }

  async findHistory(userId: string): Promise<DayAndTimeVersion[]> {
    return [...(this.historyByUser.get(userId) ?? [])];
  }
}
