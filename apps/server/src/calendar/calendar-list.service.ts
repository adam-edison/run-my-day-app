import type { GoogleCalendar } from '@run-my-day/core/calendar';

import type {
  CalendarCryptoClientInterface,
  CalendarListServiceInput,
  CalendarListServiceInterface,
  GoogleCalendarListClientInterface,
  GoogleOAuthClientInterface,
} from './calendar.domain';
import { toTokenData } from './calendar.domain';
import { CalendarNotConfiguredError, StoredTokenUnreadableError } from './calendar.error';

export class CalendarListService implements CalendarListServiceInterface {
  private readonly userId: string;
  private readonly cryptoClient: CalendarCryptoClientInterface;
  private readonly googleOAuthClient: GoogleOAuthClientInterface;
  private readonly googleCalendarListClient: GoogleCalendarListClientInterface;

  constructor(input: CalendarListServiceInput) {
    this.userId = input.signedInUser.id;
    this.cryptoClient = input.calendarCryptoClient;
    this.googleOAuthClient = input.googleOAuthClient;
    this.googleCalendarListClient = input.googleCalendarListClient;
  }

  async listCalendars(encryptedRefreshToken: string): Promise<GoogleCalendar[]> {
    const refreshToken = this.readStoredToken(encryptedRefreshToken);
    const accessToken = await this.googleOAuthClient.refreshAccessToken(refreshToken);
    return this.googleCalendarListClient.listCalendars(accessToken);
  }

  private readStoredToken(encryptedRefreshToken: string): string {
    const tokenData = toTokenData(this.userId);

    try {
      return this.cryptoClient.decrypt(encryptedRefreshToken, tokenData);
    } catch (error) {
      if (error instanceof CalendarNotConfiguredError) {
        throw error;
      }

      throw new StoredTokenUnreadableError({ cause: error });
    }
  }
}
