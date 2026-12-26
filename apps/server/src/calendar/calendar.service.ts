import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
} from '@run-my-day/core/calendar';

import type { GoogleCalendarConfig } from '../app-config.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import {
  type CalendarCallbackQuery,
  type CalendarConnectionRepositoryInterface,
  type CalendarCryptoClientInterface,
  type CalendarEventsReadServiceInterface,
  type CalendarEventRepositoryInterface,
  type CalendarServiceInput,
  type CalendarServiceInterface,
  GOOGLE_CALENDAR_SCOPES,
  type CalendarListServiceInterface,
  type GoogleOAuthClientInterface,
  toTokenData,
} from './calendar.domain';
import type { CalendarWatchServiceInterface } from './calendar-watch.domain';
import {
  BlocksCalendarMissingError,
  CalendarNotConfiguredError,
  ExpiredConnectionAttemptError,
  GoogleClientRefusedError,
  GoogleRequestError,
} from './calendar.error';

const ATTEMPT_LIFETIME_MILLISECONDS = 10 * 60 * 1000;

export class CalendarService implements CalendarServiceInterface {
  private readonly googleCalendar: GoogleCalendarConfig;
  private readonly userId: string;
  private readonly attemptData: string;
  private readonly repository: CalendarConnectionRepositoryInterface;
  private readonly calendarEventRepository: CalendarEventRepositoryInterface;
  private readonly cryptoClient: CalendarCryptoClientInterface;
  private readonly googleOAuthClient: GoogleOAuthClientInterface;
  private readonly calendarListService: CalendarListServiceInterface;
  private readonly calendarEventsReadService: CalendarEventsReadServiceInterface;
  private readonly calendarWatchService: CalendarWatchServiceInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarServiceInput) {
    this.googleCalendar = input.config.googleCalendar;
    this.userId = input.signedInUser.id;
    this.attemptData = `connection-attempt:${this.userId}`;
    this.repository = input.calendarConnectionRepository;
    this.calendarEventRepository = input.calendarEventRepository;
    this.cryptoClient = input.calendarCryptoClient;
    this.googleOAuthClient = input.googleOAuthClient;
    this.calendarListService = input.calendarListService;
    this.calendarEventsReadService = input.calendarEventsReadService;
    this.calendarWatchService = input.calendarWatchService;
    this.clockClient = input.clockClient;
    this.loggerClient = input.loggerClient;
  }

  async findStatus(): Promise<CalendarStatus> {
    const [connection] = await this.repository.findConnections(this.userId);

    if (connection === undefined) {
      return this.toUnconnectedStatus();
    }

    try {
      return await this.calendarListService.findConnectedStatus(connection);
    } catch (error) {
      if (error instanceof CalendarNotConfiguredError) {
        return this.toUnconnectedStatus();
      }

      throw error;
    }
  }

  async chooseBlocksCalendar({ calendarId }: ChooseBlocksCalendarRequest): Promise<CalendarStatus> {
    const status = await this.findStatus();

    if (status.state !== 'connected') {
      return status;
    }

    const blocksCalendar = status.calendars.find(calendar => calendar.id === calendarId);

    if (blocksCalendar === undefined) {
      throw new BlocksCalendarMissingError();
    }

    await this.calendarEventsReadService.chooseBlocksCalendar(blocksCalendar);
    await this.calendarWatchService.keepWatch();
    const [connection] = await this.repository.findConnections(this.userId);

    if (connection === undefined) {
      return this.toUnconnectedStatus();
    }

    return { ...status, blocksCalendar, lastReadAt: connection.lastReadAt?.toISOString() ?? null };
  }

  startConnection(): CalendarConnectionStart {
    if (this.googleCalendar.credentials === null) {
      throw new CalendarNotConfiguredError();
    }

    const { codeVerifier, codeChallenge } = this.cryptoClient.createProofKey();
    const expiresAt = this.clockClient.now().getTime() + ATTEMPT_LIFETIME_MILLISECONDS;
    const state = this.cryptoClient.sealAttempt({ codeVerifier, expiresAt }, this.attemptData);
    const authorizationUrl = this.googleOAuthClient.createAuthorizationUrl({
      state,
      codeChallenge,
    });
    return { authorizationUrl };
  }

  async finishConnection(query: CalendarCallbackQuery): Promise<CalendarConnectionResult> {
    if (this.googleCalendar.credentials === null) {
      return 'failed';
    }

    try {
      return await this.connect(query);
    } catch (error) {
      return this.toFailedResult(error);
    }
  }

  async disconnect(): Promise<CalendarStatus> {
    const connections = await this.repository.deleteConnections(this.userId);
    await this.calendarEventRepository.deleteEvents(this.userId);

    for (const { encryptedRefreshToken } of connections) {
      await this.calendarWatchService.stopWatches([encryptedRefreshToken]);
      await this.revokeStoredToken(encryptedRefreshToken);
    }

    return this.toUnconnectedStatus();
  }

  private toUnconnectedStatus(): CalendarStatus {
    const { credentials, missingSettings } = this.googleCalendar;
    return credentials === null
      ? { state: 'notConfigured', missingSettings }
      : { state: 'notConnected' };
  }

  private async connect({
    code,
    state,
    error,
  }: CalendarCallbackQuery): Promise<CalendarConnectionResult> {
    const codeVerifier = this.readCodeVerifier(state);

    if (error !== undefined || code === undefined) {
      return 'denied';
    }

    const grant = await this.googleOAuthClient.exchangeCode({ code, codeVerifier });

    if (!GOOGLE_CALENDAR_SCOPES.every(scope => grant.scopes.includes(scope))) {
      await this.revokeUnusedGrant(grant.refreshToken);
      return 'permissionMissing';
    }

    await this.replaceConnection(grant.refreshToken);
    return 'connected';
  }

  private readCodeVerifier(state: string | undefined): string {
    try {
      const attempt = this.cryptoClient.openAttempt(state ?? '', this.attemptData);

      if (attempt.expiresAt <= this.clockClient.now().getTime()) {
        throw new ExpiredConnectionAttemptError();
      }

      return attempt.codeVerifier;
    } catch (error) {
      throw new ExpiredConnectionAttemptError({ cause: error });
    }
  }

  private toFailedResult(error: unknown): CalendarConnectionResult {
    if (error instanceof ExpiredConnectionAttemptError) {
      return 'expired';
    }

    if (error instanceof GoogleClientRefusedError) {
      this.loggerClient.error(error, 'Google refused the Google client in the server settings');
      return 'clientRefused';
    }

    if (error instanceof GoogleRequestError) {
      this.loggerClient.error(error, 'Google did not finish a Google Calendar connection');
      return 'failed';
    }

    throw error;
  }

  private async replaceConnection(refreshToken: string): Promise<void> {
    const tokenData = toTokenData(this.userId);
    const encryptedRefreshToken = this.cryptoClient.encrypt(refreshToken, tokenData);
    const earlierConnections = await this.repository.lockConnections(this.userId);
    const earlierTokens = earlierConnections.map(connection => connection.encryptedRefreshToken);
    await this.repository.saveConnection({ userId: this.userId, encryptedRefreshToken });
    await this.calendarWatchService.restartWatch([...earlierTokens, encryptedRefreshToken]);
  }

  private async revokeUnusedGrant(refreshToken: string): Promise<void> {
    const connections = await this.repository.findConnections(this.userId);

    if (connections.length === 0) {
      await this.revokeQuietly(refreshToken);
    }
  }

  private async revokeStoredToken(encryptedRefreshToken: string): Promise<void> {
    try {
      const tokenData = toTokenData(this.userId);
      const token = this.cryptoClient.decrypt(encryptedRefreshToken, tokenData);
      await this.revokeQuietly(token);
    } catch (error) {
      this.loggerClient.error(error, 'A stored Google Calendar token could not be read');
    }
  }

  private async revokeQuietly(token: string): Promise<void> {
    try {
      await this.googleOAuthClient.revokeToken(token);
    } catch (error) {
      this.loggerClient.error(error, 'A Google Calendar token was not revoked');
    }
  }
}
