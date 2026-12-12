import type { DayAndTimeSettings, DayAndTimeVersion } from '@run-my-day/core/day-and-time';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface NewDayAndTimeVersion extends DayAndTimeVersion {
  userId: string;
}

export interface DayAndTimeRepositoryInterface {
  addVersion(version: NewDayAndTimeVersion): Promise<DayAndTimeVersion>;
  findHistory(userId: string): Promise<DayAndTimeVersion[]>;
}

export interface DayAndTimeServiceInterface {
  findHistory(): Promise<DayAndTimeVersion[]>;
  saveSettings(settings: DayAndTimeSettings): Promise<DayAndTimeVersion>;
}

export interface DayAndTimeRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface DayAndTimeServiceInput {
  signedInUser: SignedInUser;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface DayAndTimeControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
