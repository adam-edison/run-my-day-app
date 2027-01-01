import type { AppConfig } from '../app-config.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import type { CalendarReadRunnerInterface } from './calendar-check.domain';
import type { BlocksCalendarRepositoryInterface } from './blocks-calendar.domain';
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
} from './calendar.domain';

export const GOOGLE_CALENDAR_NOTIFICATIONS_PATH = '/api/calendar/google/notifications';

export interface CalendarWatch {
  userId: string;
  calendarId: string;
  channelId: string;
  resourceId: string;
  address: string;
  expiresAt: Date;
}

export interface ChannelStart {
  accessToken: string;
  calendarId: string;
  channelId: string;
  channelToken: string;
  address: string;
}

export interface StartedChannel {
  resourceId: string;
  expiresAt: Date | null;
}

export interface ChannelStop {
  accessToken: string;
  channelId: string;
  resourceId: string;
}

export interface GoogleCalendarWatchClientInterface {
  startChannel(start: ChannelStart): Promise<StartedChannel>;
  stopChannel(stop: ChannelStop): Promise<void>;
}

export interface CalendarWatchRepositoryInterface {
  listWatches(userId: string): Promise<CalendarWatch[]>;
  saveWatch(watch: CalendarWatch): Promise<void>;
  deleteWatches(userId: string, watches: CalendarWatch[]): Promise<void>;
}

export interface CalendarWatchRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export type WatchStart = Pick<ChannelStart, 'accessToken' | 'calendarId' | 'address'>;

export interface CalendarWatchServiceInterface {
  keepWatch(): Promise<void>;
  restartWatch(encryptedRefreshTokens: string[]): Promise<void>;
  stopWatches(encryptedRefreshTokens: string[]): Promise<void>;
}

export interface CalendarWatchServiceInput {
  config: AppConfig;
  signedInUser: SignedInUser;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  blocksCalendarRepository: BlocksCalendarRepositoryInterface;
  calendarWatchRepository: CalendarWatchRepositoryInterface;
  calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleCalendarWatchClient: GoogleCalendarWatchClientInterface;
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export interface ChannelIdentity {
  channelId: string;
  channelToken: string;
}

export interface CalendarNotificationServiceInterface {
  findUserIdOrThrow(channel: ChannelIdentity): string;
  readChangedCalendar(userId: string): Promise<void>;
}

export interface CalendarNotificationServiceInput {
  calendarCryptoClient: CalendarCryptoClientInterface;
  calendarReadRunner: CalendarReadRunnerInterface;
  loggerClient: LoggerClientInterface;
}
