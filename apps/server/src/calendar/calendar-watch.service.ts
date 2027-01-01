import type { GoogleCalendarConfig } from '../app-config.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import type {
  CalendarWatch,
  CalendarWatchRepositoryInterface,
  CalendarWatchServiceInput,
  CalendarWatchServiceInterface,
  GoogleCalendarWatchClientInterface,
  WatchStart,
} from './calendar-watch.domain';
import type { BlocksCalendarRepositoryInterface } from './blocks-calendar.domain';
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
} from './calendar.domain';
import {
  CalendarNotConfiguredError,
  GoogleClientRefusedError,
  GoogleGrantRejectedError,
  GoogleRequestError,
  StoredTokenUnreadableError,
} from './calendar.error';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
const RENEWAL_MILLISECONDS = DAY_MILLISECONDS;
const DEFAULT_LIFETIME_MILLISECONDS = 7 * DAY_MILLISECONDS;

export class CalendarWatchService implements CalendarWatchServiceInterface {
  private readonly googleCalendar: GoogleCalendarConfig;
  private readonly userId: string;
  private readonly calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  private readonly blocksCalendarRepository: BlocksCalendarRepositoryInterface;
  private readonly calendarWatchRepository: CalendarWatchRepositoryInterface;
  private readonly calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  private readonly cryptoClient: CalendarCryptoClientInterface;
  private readonly googleCalendarWatchClient: GoogleCalendarWatchClientInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarWatchServiceInput) {
    this.googleCalendar = input.config.googleCalendar;
    this.userId = input.signedInUser.id;
    this.calendarConnectionRepository = input.calendarConnectionRepository;
    this.blocksCalendarRepository = input.blocksCalendarRepository;
    this.calendarWatchRepository = input.calendarWatchRepository;
    this.calendarAccessTokenService = input.calendarAccessTokenService;
    this.cryptoClient = input.calendarCryptoClient;
    this.googleCalendarWatchClient = input.googleCalendarWatchClient;
    this.clockClient = input.clockClient;
    this.loggerClient = input.loggerClient;
  }

  async keepWatch(): Promise<void> {
    const { notificationsAddress: address } = this.googleCalendar;

    if (address === null) {
      return;
    }

    const [connection] = await this.calendarConnectionRepository.lockConnections(this.userId);

    if (connection === undefined) {
      return;
    }

    const calendars = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);
    const calendarIds = calendars.map(calendar => calendar.id);
    const watches = await this.calendarWatchRepository.listWatches(this.userId);
    const currentWatches = watches.filter(
      watch => calendarIds.includes(watch.calendarId) && this.isCurrent(watch, address)
    );
    const unwatchedIds = calendarIds.filter(
      calendarId => !currentWatches.some(watch => watch.calendarId === calendarId)
    );
    const earlierWatches = watches.filter(watch => !currentWatches.includes(watch));

    if (unwatchedIds.length === 0 && earlierWatches.length === 0) {
      return;
    }

    try {
      const { encryptedRefreshToken } = connection;
      const accessToken =
        await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
      const refusedIds = await this.startWatches(unwatchedIds, { accessToken, address });
      const endedWatches = earlierWatches.filter(watch => !refusedIds.includes(watch.calendarId));
      await this.calendarWatchRepository.deleteWatches(this.userId, endedWatches);
      await this.stopAtGoogle(accessToken, endedWatches);
    } catch (error) {
      this.reportFailure(error);
    }
  }

  async restartWatch(encryptedRefreshTokens: string[]): Promise<void> {
    await this.stopWatches(encryptedRefreshTokens);
    await this.keepWatch();
  }

  async stopWatches(encryptedRefreshTokens: string[]): Promise<void> {
    const watches = await this.calendarWatchRepository.listWatches(this.userId);

    if (watches.length === 0) {
      return;
    }

    await this.calendarWatchRepository.deleteWatches(this.userId, watches);

    for (const encryptedRefreshToken of encryptedRefreshTokens) {
      if (await this.isStoppedWith(encryptedRefreshToken, watches)) {
        return;
      }
    }
  }

  private async isStoppedWith(
    encryptedRefreshToken: string,
    watches: CalendarWatch[]
  ): Promise<boolean> {
    try {
      const accessToken =
        await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
      await this.stopAtGoogle(accessToken, watches);
      return true;
    } catch (error) {
      this.reportFailure(error);
      return false;
    }
  }

  private isCurrent(watch: CalendarWatch, address: string): boolean {
    const renewsAt = watch.expiresAt.getTime() - RENEWAL_MILLISECONDS;
    return watch.address === address && renewsAt > this.clockClient.now().getTime();
  }

  private async startWatches(
    calendarIds: string[],
    start: Omit<WatchStart, 'calendarId'>
  ): Promise<string[]> {
    const answers = calendarIds.map(calendarId => this.startAtGoogle({ ...start, calendarId }));
    const started = (await Promise.all(answers)).flat();

    for (const watch of started) {
      await this.calendarWatchRepository.saveWatch(watch);
    }

    return calendarIds.filter(id => !started.some(({ calendarId }) => calendarId === id));
  }

  private async startAtGoogle(start: WatchStart): Promise<CalendarWatch[]> {
    try {
      return [await this.startWatch(start)];
    } catch (error) {
      this.reportFailure(error);
      return [];
    }
  }

  private async startWatch({
    accessToken,
    calendarId,
    address,
  }: WatchStart): Promise<CalendarWatch> {
    const { channelId, channelToken } = this.cryptoClient.createChannel(this.userId);
    const now = this.clockClient.now().getTime();
    const { resourceId, expiresAt } = await this.googleCalendarWatchClient.startChannel({
      accessToken,
      calendarId,
      channelId,
      channelToken,
      address,
    });
    return {
      userId: this.userId,
      calendarId,
      channelId,
      resourceId,
      address,
      expiresAt: expiresAt ?? new Date(now + DEFAULT_LIFETIME_MILLISECONDS),
    };
  }

  private async stopAtGoogle(accessToken: string, watches: CalendarWatch[]): Promise<void> {
    const now = this.clockClient.now();
    const runningWatches = watches.filter(watch => watch.expiresAt > now);
    const answers = runningWatches.map(async ({ channelId, resourceId }) => {
      try {
        await this.googleCalendarWatchClient.stopChannel({ accessToken, channelId, resourceId });
      } catch (error) {
        this.reportFailure(error);
      }
    });
    await Promise.all(answers);
  }

  private reportFailure(error: unknown): void {
    if (error instanceof CalendarNotConfiguredError) {
      return;
    }

    if (error instanceof GoogleGrantRejectedError || error instanceof StoredTokenUnreadableError) {
      this.loggerClient.warn('A Google Calendar watch was not changed: connect the calendar again');
      return;
    }

    if (error instanceof GoogleRequestError || error instanceof GoogleClientRefusedError) {
      this.loggerClient.error(error, 'A Google Calendar watch was not changed');
      return;
    }

    throw error;
  }
}
