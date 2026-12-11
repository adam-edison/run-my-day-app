import type { DayAndTimeSettings, DayAndTimeVersion } from '@run-my-day/core/day-and-time';

import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  DayAndTimeRepositoryInterface,
  DayAndTimeServiceInput,
  DayAndTimeServiceInterface,
} from './day-and-time.domain';

export class DayAndTimeService implements DayAndTimeServiceInterface {
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor({ signedInUser, dayAndTimeRepository, clockClient }: DayAndTimeServiceInput) {
    this.userId = signedInUser.id;
    this.dayAndTimeRepository = dayAndTimeRepository;
    this.clockClient = clockClient;
  }

  findHistory(): Promise<DayAndTimeVersion[]> {
    return this.dayAndTimeRepository.findHistory(this.userId);
  }

  saveSettings(settings: DayAndTimeSettings): Promise<DayAndTimeVersion> {
    const effectiveFrom = this.clockClient.now().toISOString();
    return this.dayAndTimeRepository.addVersion({
      ...settings,
      effectiveFrom,
      userId: this.userId,
    });
  }
}
