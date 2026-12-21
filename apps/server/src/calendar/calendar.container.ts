import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { CalendarAccessTokenService } from './calendar-access-token.service';
import { CalendarBackupCheckService } from './calendar-backup-check.service';
import { CalendarController } from './calendar.controller';
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
  CalendarEventRepositoryInterface,
  CalendarEventsReadServiceInterface,
  CalendarListServiceInterface,
  CalendarServiceInterface,
  GoogleCalendarEventsClientInterface,
  GoogleCalendarListClientInterface,
  GoogleOAuthClientInterface,
  CalendarReadRunnerInterface,
} from './calendar.domain';
import { CalendarReadRunnerClient } from './calendar-read-runner.client';
import { CalendarEventsReadService } from './calendar-events-read.service';
import { CalendarEventRepository } from './calendar-event.repository';
import { CalendarService } from './calendar.service';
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
  calendarBackupCheckService: CalendarBackupCheckService;
  calendarReadRunner: CalendarReadRunnerInterface;
  calendarService: CalendarServiceInterface;
  calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  calendarListService: CalendarListServiceInterface;
  calendarEventsReadService: CalendarEventsReadServiceInterface;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  calendarEventRepository: CalendarEventRepositoryInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  googleCalendarListClient: GoogleCalendarListClientInterface;
  googleCalendarEventsClient: GoogleCalendarEventsClientInterface;
}

export function addCalendarServices(container: AppContainer): void {
  container.register({
    calendarController: asClass(CalendarController).singleton(),
    calendarCallbackMiddleware: asClass(CalendarCallbackMiddleware).singleton(),
    calendarBackupCheckService: asClass(CalendarBackupCheckService).singleton(),
    calendarReadRunner: asClass(CalendarReadRunnerClient).singleton(),
    calendarService: asClass(CalendarService).scoped(),
    calendarAccessTokenService: asClass(CalendarAccessTokenService).scoped(),
    calendarListService: asClass(CalendarListService).scoped(),
    calendarEventsReadService: asClass(CalendarEventsReadService).scoped(),
    calendarConnectionRepository: asClass(CalendarConnectionRepository).scoped(),
    calendarEventRepository: asClass(CalendarEventRepository).scoped(),
    calendarCryptoClient: asClass(CalendarCryptoClient).singleton(),
    googleOAuthClient: asClass(GoogleOAuthClient).singleton(),
    googleCalendarListClient: asClass(GoogleCalendarListClient).singleton(),
    googleCalendarEventsClient: asClass(GoogleCalendarEventsClient).singleton(),
  });
}
