import {
  type DayAndTimeVersion,
  dayAndTimeVersionSchema,
  toPrimaryTimeZone,
} from '@run-my-day/core/day-and-time';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  DayAndTimeRepositoryInput,
  DayAndTimeRepositoryInterface,
  NewDayAndTimeVersion,
} from './day-and-time.domain';
import { dayAndTimeSettings } from './day-and-time.schema';

const versionColumns = {
  effectiveFrom: dayAndTimeSettings.effectiveFrom,
  dayStartsAt: dayAndTimeSettings.dayStartsAt,
  timeZoneMode: dayAndTimeSettings.timeZoneMode,
  timeZone: dayAndTimeSettings.timeZone,
  firstDayOfWeek: dayAndTimeSettings.firstDayOfWeek,
};

export class DayAndTimeRepository implements DayAndTimeRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: DayAndTimeRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addVersion({
    effectiveFrom,
    ...version
  }: NewDayAndTimeVersion): Promise<DayAndTimeVersion> {
    const [row] = await this.transaction
      .insert(dayAndTimeSettings)
      .values({ ...version, effectiveFrom: new Date(effectiveFrom) })
      .returning(versionColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no day and time settings after inserting them');
    }

    return this.toVersion(row);
  }

  async findHistory(userId: string): Promise<DayAndTimeVersion[]> {
    const ownedByUser = eq(dayAndTimeSettings.userId, userId);
    const rows = await this.transaction
      .select(versionColumns)
      .from(dayAndTimeSettings)
      .where(ownedByUser)
      .orderBy(dayAndTimeSettings.effectiveFrom, dayAndTimeSettings.sequence);

    return rows.map(this.toVersion);
  }

  private toVersion({
    effectiveFrom,
    dayStartsAt,
    timeZone,
    ...row
  }: Pick<typeof dayAndTimeSettings.$inferSelect, keyof typeof versionColumns>): DayAndTimeVersion {
    return dayAndTimeVersionSchema.parse({
      ...row,
      effectiveFrom: effectiveFrom.toISOString(),
      dayStartsAt: dayStartsAt.slice(0, 5),
      timeZone: toPrimaryTimeZone(timeZone),
    });
  }
}
