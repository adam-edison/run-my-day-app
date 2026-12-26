import type { CalendarStatus, GoogleCalendar } from '@run-my-day/core/calendar';

import type { LoggerClientInterface } from '../logging/logging.domain';

import type {
  CalendarAccessTokenServiceInterface,
  CalendarListServiceInput,
  CalendarListServiceInterface,
  CalendarSettingsRepositoryInterface,
  GoogleCalendarListClientInterface,
  StoredCalendarConnection,
  UnlistedCalendarsState,
} from './calendar.domain';
import {
  GoogleClientRefusedError,
  GoogleGrantRejectedError,
  GoogleRequestError,
  StoredTokenUnreadableError,
} from './calendar.error';

export class CalendarListService implements CalendarListServiceInterface {
  private readonly userId: string;
  private readonly calendarSettingsRepository: CalendarSettingsRepositoryInterface;
  private readonly calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  private readonly googleCalendarListClient: GoogleCalendarListClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarListServiceInput) {
    this.userId = input.signedInUser.id;
    this.calendarSettingsRepository = input.calendarSettingsRepository;
    this.calendarAccessTokenService = input.calendarAccessTokenService;
    this.googleCalendarListClient = input.googleCalendarListClient;
    this.loggerClient = input.loggerClient;
  }

  async findConnectedStatus({
    encryptedRefreshToken,
    blocksCalendar,
    lastReadAt,
  }: StoredCalendarConnection): Promise<CalendarStatus> {
    const daysAhead = await this.calendarSettingsRepository.findDaysAhead(this.userId);

    try {
      const calendars = await this.listCalendars(encryptedRefreshToken);
      return {
        state: 'connected',
        calendars,
        blocksCalendar,
        lastReadAt: lastReadAt?.toISOString() ?? null,
        daysAhead,
      };
    } catch (error) {
      return { state: this.toFailureState(error), daysAhead };
    }
  }

  private async listCalendars(encryptedRefreshToken: string): Promise<GoogleCalendar[]> {
    const accessToken =
      await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
    return this.googleCalendarListClient.listCalendars(accessToken);
  }

  private toFailureState(error: unknown): UnlistedCalendarsState {
    if (error instanceof GoogleClientRefusedError) {
      this.loggerClient.error(error, 'Google refused the Google client in the server settings');
      return 'clientRefused';
    }

    if (error instanceof GoogleGrantRejectedError) {
      this.loggerClient.warn('Google rejected the stored Google Calendar grant');
      return 'reconnectNeeded';
    }

    if (error instanceof StoredTokenUnreadableError) {
      this.loggerClient.warn('The stored Google Calendar token could not be decrypted');
      return 'reconnectNeeded';
    }

    if (error instanceof GoogleRequestError) {
      this.loggerClient.error(error, 'Google did not send the calendar list');
      return 'calendarsUnavailable';
    }

    throw error;
  }
}
