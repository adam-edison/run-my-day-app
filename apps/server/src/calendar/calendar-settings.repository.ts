import { DEFAULT_DAYS_AHEAD } from '@run-my-day/core/calendar';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  CalendarSettingsRepositoryInput,
  CalendarSettingsRepositoryInterface,
} from './calendar.domain';
import { calendarSettings } from './calendar-settings.schema';

export class CalendarSettingsRepository implements CalendarSettingsRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarSettingsRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findDaysAhead(userId: string): Promise<number> {
    const ownedByUser = eq(calendarSettings.userId, userId);
    const [settings] = await this.transaction
      .select({ daysAhead: calendarSettings.daysAhead })
      .from(calendarSettings)
      .where(ownedByUser);
    return settings?.daysAhead ?? DEFAULT_DAYS_AHEAD;
  }

  async saveDaysAhead(userId: string, daysAhead: number): Promise<void> {
    await this.transaction
      .insert(calendarSettings)
      .values({ userId, daysAhead })
      .onConflictDoUpdate({ target: calendarSettings.userId, set: { daysAhead } });
  }
}
