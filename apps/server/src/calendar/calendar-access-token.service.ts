import type {
  CalendarAccessTokenServiceInput,
  CalendarAccessTokenServiceInterface,
  CalendarCryptoClientInterface,
  GoogleOAuthClientInterface,
} from './calendar.domain';
import { toTokenData } from './calendar.domain';
import { CalendarNotConfiguredError, StoredTokenUnreadableError } from './calendar.error';

export class CalendarAccessTokenService implements CalendarAccessTokenServiceInterface {
  private readonly userId: string;
  private readonly cryptoClient: CalendarCryptoClientInterface;
  private readonly googleOAuthClient: GoogleOAuthClientInterface;

  constructor(input: CalendarAccessTokenServiceInput) {
    this.userId = input.signedInUser.id;
    this.cryptoClient = input.calendarCryptoClient;
    this.googleOAuthClient = input.googleOAuthClient;
  }

  createAccessToken(encryptedRefreshToken: string): Promise<string> {
    const refreshToken = this.readStoredToken(encryptedRefreshToken);
    return this.googleOAuthClient.refreshAccessToken(refreshToken);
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
