import type { CalendarStatus, GoogleCalendar } from '@run-my-day/core/calendar';

import type { LoggerClientInterface } from '../logging/logging.domain';

import type {
  CalendarAccessTokenServiceInterface,
  CalendarListServiceInput,
  CalendarListServiceInterface,
  GoogleCalendarListClientInterface,
  StoredCalendarConnection,
} from './calendar.domain';
import {
  GoogleClientRefusedError,
  GoogleGrantRejectedError,
  GoogleRequestError,
  StoredTokenUnreadableError,
} from './calendar.error';

export class CalendarListService implements CalendarListServiceInterface {
  private readonly calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  private readonly googleCalendarListClient: GoogleCalendarListClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarListServiceInput) {
    this.calendarAccessTokenService = input.calendarAccessTokenService;
    this.googleCalendarListClient = input.googleCalendarListClient;
    this.loggerClient = input.loggerClient;
  }

  async findConnectedStatus({
    encryptedRefreshToken,
    blocksCalendar,
    lastReadAt,
  }: StoredCalendarConnection): Promise<CalendarStatus> {
    try {
      const calendars = await this.listCalendars(encryptedRefreshToken);
      return {
        state: 'connected',
        calendars,
        blocksCalendar,
        lastReadAt: lastReadAt?.toISOString() ?? null,
      };
    } catch (error) {
      return this.toFailureStatus(error);
    }
  }

  private async listCalendars(encryptedRefreshToken: string): Promise<GoogleCalendar[]> {
    const accessToken =
      await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
    return this.googleCalendarListClient.listCalendars(accessToken);
  }

  private toFailureStatus(error: unknown): CalendarStatus {
    if (error instanceof GoogleClientRefusedError) {
      this.loggerClient.error(error, 'Google refused the Google client in the server settings');
      return { state: 'clientRefused' };
    }

    if (error instanceof GoogleGrantRejectedError) {
      this.loggerClient.warn('Google rejected the stored Google Calendar grant');
      return { state: 'reconnectNeeded' };
    }

    if (error instanceof StoredTokenUnreadableError) {
      this.loggerClient.warn('The stored Google Calendar token could not be decrypted');
      return { state: 'reconnectNeeded' };
    }

    if (error instanceof GoogleRequestError) {
      this.loggerClient.error(error, 'Google did not send the calendar list');
      return { state: 'calendarsUnavailable' };
    }

    throw error;
  }
}
