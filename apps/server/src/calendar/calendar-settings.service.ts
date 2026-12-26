import type { ReadAhead } from '@run-my-day/core/calendar';

import type {
  CalendarSettingsRepositoryInterface,
  CalendarSettingsServiceInput,
  CalendarSettingsServiceInterface,
} from './calendar.domain';

export class CalendarSettingsService implements CalendarSettingsServiceInterface {
  private readonly userId: string;
  private readonly calendarSettingsRepository: CalendarSettingsRepositoryInterface;

  constructor({ signedInUser, calendarSettingsRepository }: CalendarSettingsServiceInput) {
    this.userId = signedInUser.id;
    this.calendarSettingsRepository = calendarSettingsRepository;
  }

  async saveReadAhead(readAhead: ReadAhead): Promise<ReadAhead> {
    await this.calendarSettingsRepository.saveDaysAhead(this.userId, readAhead.daysAhead);
    return readAhead;
  }
}
