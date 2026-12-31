import type { AppConfig } from '../app-config.domain';
import type { DatabaseClientInterface } from '../database/database.domain';
import type { ChangeNoticeClientInterface } from '../device-sync/device-sync.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';

export interface CalendarBackupCheckServiceInterface {
  start(): void;
  checkCalendars(): Promise<void>;
}

export interface CalendarReadRunnerInterface {
  listReadUserIds(): Promise<string[]>;
  isReadUser(userId: string): Promise<boolean>;
  readCalendarForUser(userId: string): Promise<void>;
  keepWatchForUser(userId: string): Promise<void>;
}

export interface CalendarReadServices {
  calendarEventsReadService: { readEvents: () => Promise<unknown> };
  calendarWatchService: { keepWatch: () => Promise<void> };
}

interface CalendarReadScope {
  register: (registrations: Record<string, unknown>) => unknown;
  cradle: CalendarReadServices;
  dispose: () => Promise<void>;
}

export interface CalendarReadRunnerInput {
  appContainer: { createScope: () => CalendarReadScope };
  databaseClient: DatabaseClientInterface;
  changeNoticeClient: ChangeNoticeClientInterface;
}

export interface CalendarBackupCheckServiceInput {
  calendarReadRunner: CalendarReadRunnerInterface;
  loggerClient: LoggerClientInterface;
  config: AppConfig;
}
