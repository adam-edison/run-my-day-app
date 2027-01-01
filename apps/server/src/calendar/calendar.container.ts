import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { BlocksCalendarRepository } from './blocks-calendar.repository';
import { CalendarAccessTokenService } from './calendar-access-token.service';
import { CalendarBackupCheckService } from './calendar-backup-check.service';
import { CalendarController } from './calendar.controller';
import type { BlocksCalendarRepositoryInterface } from './blocks-calendar.domain';
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
  CalendarEventRepositoryInterface,
  CalendarEventsReadServiceInterface,
  CalendarListServiceInterface,
  CalendarServiceInterface,
  CalendarSettingsRepositoryInterface,
  CalendarSettingsServiceInterface,
  GoogleCalendarEventsClientInterface,
  GoogleCalendarListClientInterface,
  GoogleOAuthClientInterface,
} from './calendar.domain';
import type { CalendarReadRunnerInterface } from './calendar-check.domain';
import type {
  CalendarNotificationServiceInterface,
  CalendarWatchRepositoryInterface,
  CalendarWatchServiceInterface,
  GoogleCalendarWatchClientInterface,
} from './calendar-watch.domain';
import { CalendarNotificationMiddleware } from './calendar-notification.middleware';
import { CalendarNotificationService } from './calendar-notification.service';
import { CalendarWatchRepository } from './calendar-watch.repository';
import { CalendarWatchService } from './calendar-watch.service';
import { GoogleCalendarWatchClient } from './google-calendar-watch.client';
import { CalendarReadRunnerClient } from './calendar-read-runner.client';
import { CalendarEventsReadService } from './calendar-events-read.service';
import { CalendarEventRepository } from './calendar-event.repository';
import { CalendarService } from './calendar.service';
import { CalendarSettingsRepository } from './calendar-settings.repository';
import { CalendarSettingsService } from './calendar-settings.service';
import { CalendarCallbackMiddleware } from './calendar-callback.middleware';
import { CalendarConnectionRepository } from './calendar-connection.repository';
import { CalendarListService } from './calendar-list.service';
import { CalendarCryptoClient } from './calendar-crypto.client';
import { GoogleCalendarEventsClient } from './google-calendar-events.client';
import { GoogleCalendarListClient } from './google-calendar-list.client';
import { GoogleOAuthClient } from './google-oauth.client';

export interface CalendarServices {
  calendarController: CalendarController;
  calendarCallbackMiddleware: CalendarCallbackMiddleware;
  calendarNotificationMiddleware: CalendarNotificationMiddleware;
  calendarNotificationService: CalendarNotificationServiceInterface;
  calendarBackupCheckService: CalendarBackupCheckService;
  calendarReadRunner: CalendarReadRunnerInterface;
  calendarService: CalendarServiceInterface;
  calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  calendarListService: CalendarListServiceInterface;
  calendarEventsReadService: CalendarEventsReadServiceInterface;
  calendarWatchService: CalendarWatchServiceInterface;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  blocksCalendarRepository: BlocksCalendarRepositoryInterface;
  calendarWatchRepository: CalendarWatchRepositoryInterface;
  calendarEventRepository: CalendarEventRepositoryInterface;
  calendarSettingsRepository: CalendarSettingsRepositoryInterface;
  calendarSettingsService: CalendarSettingsServiceInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  googleCalendarListClient: GoogleCalendarListClientInterface;
  googleCalendarEventsClient: GoogleCalendarEventsClientInterface;
  googleCalendarWatchClient: GoogleCalendarWatchClientInterface;
}

export function addCalendarServices(container: AppContainer): void {
  container.register({
    calendarController: asClass(CalendarController).singleton(),
    calendarCallbackMiddleware: asClass(CalendarCallbackMiddleware).singleton(),
    calendarNotificationMiddleware: asClass(CalendarNotificationMiddleware).singleton(),
    calendarNotificationService: asClass(CalendarNotificationService).singleton(),
    calendarBackupCheckService: asClass(CalendarBackupCheckService).singleton(),
    calendarReadRunner: asClass(CalendarReadRunnerClient).singleton(),
    calendarService: asClass(CalendarService).scoped(),
    calendarAccessTokenService: asClass(CalendarAccessTokenService).scoped(),
    calendarListService: asClass(CalendarListService).scoped(),
    calendarEventsReadService: asClass(CalendarEventsReadService).scoped(),
    calendarWatchService: asClass(CalendarWatchService).scoped(),
    blocksCalendarRepository: asClass(BlocksCalendarRepository).scoped(),
    calendarWatchRepository: asClass(CalendarWatchRepository).scoped(),
    calendarConnectionRepository: asClass(CalendarConnectionRepository).scoped(),
    calendarEventRepository: asClass(CalendarEventRepository).scoped(),
    calendarSettingsRepository: asClass(CalendarSettingsRepository).scoped(),
    calendarSettingsService: asClass(CalendarSettingsService).scoped(),
    calendarCryptoClient: asClass(CalendarCryptoClient).singleton(),
    googleOAuthClient: asClass(GoogleOAuthClient).singleton(),
    googleCalendarListClient: asClass(GoogleCalendarListClient).singleton(),
    googleCalendarEventsClient: asClass(GoogleCalendarEventsClient).singleton(),
    googleCalendarWatchClient: asClass(GoogleCalendarWatchClient).singleton(),
  });
}
