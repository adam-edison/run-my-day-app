import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { CalendarController } from './calendar.controller';
import type {
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
  CalendarListServiceInterface,
  CalendarServiceInterface,
  GoogleCalendarListClientInterface,
  GoogleOAuthClientInterface,
} from './calendar.domain';
import { CalendarService } from './calendar.service';
import { CalendarCallbackMiddleware } from './calendar-callback.middleware';
import { CalendarConnectionRepository } from './calendar-connection.repository';
import { CalendarListService } from './calendar-list.service';
import { CalendarCryptoClient } from './calendar-crypto.client';
import { GoogleCalendarListClient } from './google-calendar-list.client';
import { GoogleOAuthClient } from './google-oauth.client';

export interface CalendarServices {
  calendarController: CalendarController;
  calendarCallbackMiddleware: CalendarCallbackMiddleware;
  calendarService: CalendarServiceInterface;
  calendarListService: CalendarListServiceInterface;
  calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  calendarCryptoClient: CalendarCryptoClientInterface;
  googleOAuthClient: GoogleOAuthClientInterface;
  googleCalendarListClient: GoogleCalendarListClientInterface;
}

export function addCalendarServices(container: AppContainer): void {
  container.register({
    calendarController: asClass(CalendarController).singleton(),
    calendarCallbackMiddleware: asClass(CalendarCallbackMiddleware).singleton(),
    calendarService: asClass(CalendarService).scoped(),
    calendarListService: asClass(CalendarListService).scoped(),
    calendarConnectionRepository: asClass(CalendarConnectionRepository).scoped(),
    calendarCryptoClient: asClass(CalendarCryptoClient).singleton(),
    googleOAuthClient: asClass(GoogleOAuthClient).singleton(),
    googleCalendarListClient: asClass(GoogleCalendarListClient).singleton(),
  });
}
