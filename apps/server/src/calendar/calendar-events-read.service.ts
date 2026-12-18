import { toCalendarReadWindow } from '@run-my-day/core/calendar';
import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';

import type {
  CalendarConnectionRepositoryInterface,
  CalendarCryptoClientInterface,
  CalendarEventRepositoryInterface,
  CalendarEventsReadServiceInput,
  CalendarEventsReadServiceInterface,
  GoogleCalendarEventsClientInterface,
  GoogleOAuthClientInterface,
  StoredCalendarConnection,
} from './calendar.domain';
import { toTokenData } from './calendar.domain';
import { CalendarNotConfiguredError } from './calendar.error';

export class CalendarEventsReadService implements CalendarEventsReadServiceInterface {
  private readonly userId: string;
  private readonly calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  private readonly calendarEventRepository: CalendarEventRepositoryInterface;
  private readonly calendarCryptoClient: CalendarCryptoClientInterface;
  private readonly googleOAuthClient: GoogleOAuthClientInterface;
  private readonly googleCalendarEventsClient: GoogleCalendarEventsClientInterface;
  private readonly dayAndTimeRepository: {
    findHistory: (userId: string) => Promise<DayAndTimeVersion[]>;
  };
  private readonly clockClient: CalendarEventsReadServiceInput['clockClient'];
  private readonly loggerClient: CalendarEventsReadServiceInput['loggerClient'];

  constructor(input: CalendarEventsReadServiceInput) {
    this.userId = input.signedInUser.id;
    this.calendarConnectionRepository = input.calendarConnectionRepository;
    this.calendarEventRepository = input.calendarEventRepository;
    this.calendarCryptoClient = input.calendarCryptoClient;
    this.googleOAuthClient = input.googleOAuthClient;
    this.googleCalendarEventsClient = input.googleCalendarEventsClient;
    this.dayAndTimeRepository = input.dayAndTimeRepository;
    this.clockClient = input.clockClient;
    this.loggerClient = input.loggerClient;
  }

  async readEvents(): Promise<CalendarEventsRead> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);
    if (connection === undefined || connection.blocksCalendar === null) {
      return this.readStored();
    }

    await this.tryRead(connection);
    return this.readStored();
  }

  private async tryRead(connection: StoredCalendarConnection): Promise<void> {
    try {
      await this.readAndStore(connection);
    } catch (error) {
      if (!(error instanceof CalendarNotConfiguredError)) {
        this.loggerClient.error(error, 'Google Calendar events were not read');
      }
    }
  }

  private async readAndStore(connection: StoredCalendarConnection): Promise<void> {
    const tokenData = toTokenData(this.userId);
    const refreshToken = this.calendarCryptoClient.decrypt(
      connection.encryptedRefreshToken,
      tokenData
    );
    const accessToken = await this.googleOAuthClient.refreshAccessToken(refreshToken);
    const versions = await this.dayAndTimeRepository.findHistory(this.userId);
    const history = toDayAndTimeHistory(versions as DayAndTimeVersion[], 'UTC');
    const timeZone = history.at(-1)?.timeZone ?? 'UTC';
    const now = this.clockClient.now();
    const nowIso = now.toISOString();
    const window = toCalendarReadWindow({ now: nowIso, timeZone });
    const calendarId = connection.blocksCalendar?.id ?? '';
    const events = await this.googleCalendarEventsClient.listEvents({
      accessToken,
      calendarId,
      ...window,
    });
    await this.calendarEventRepository.replaceEvents(this.userId, events);
    await this.calendarConnectionRepository.saveLastReadAt(this.userId, now);
  }

  private async readStored(): Promise<CalendarEventsRead> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);
    const events = await this.calendarEventRepository.listEvents(this.userId);
    const lastReadAt = connection?.lastReadAt?.toISOString() ?? null;
    return { events, lastReadAt };
  }
}
