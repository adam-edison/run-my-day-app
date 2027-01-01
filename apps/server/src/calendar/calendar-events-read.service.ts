import { toCalendarDayWindow, toCalendarReadWindow } from '@run-my-day/core/calendar';
import type {
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
  CalendarReadWindow,
  GoogleCalendar,
} from '@run-my-day/core/calendar';
import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import type { BlocksCalendarRepositoryInterface } from './blocks-calendar.domain';
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnection,
  CalendarConnectionRepositoryInterface,
  CalendarEventRepositoryInterface,
  CalendarEventsReadRequest,
  CalendarEventsReadServiceInput,
  CalendarEventsReadServiceInterface,
  CalendarSettingsRepositoryInterface,
  GoogleCalendarEventsClientInterface,
  GoogleEventsRead,
} from './calendar.domain';
import {
  CalendarNotConfiguredError,
  CalendarNotReadError,
  GoogleClientRefusedError,
  GoogleGrantRejectedError,
  GoogleRequestError,
  StoredTokenUnreadableError,
} from './calendar.error';

export class CalendarEventsReadService implements CalendarEventsReadServiceInterface {
  private readonly userId: string;
  private readonly calendarConnectionRepository: CalendarConnectionRepositoryInterface;
  private readonly blocksCalendarRepository: BlocksCalendarRepositoryInterface;
  private readonly calendarEventRepository: CalendarEventRepositoryInterface;
  private readonly calendarSettingsRepository: CalendarSettingsRepositoryInterface;
  private readonly calendarAccessTokenService: CalendarAccessTokenServiceInterface;
  private readonly googleCalendarEventsClient: GoogleCalendarEventsClientInterface;
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarEventsReadServiceInput) {
    this.userId = input.signedInUser.id;
    this.calendarConnectionRepository = input.calendarConnectionRepository;
    this.blocksCalendarRepository = input.blocksCalendarRepository;
    this.calendarEventRepository = input.calendarEventRepository;
    this.calendarSettingsRepository = input.calendarSettingsRepository;
    this.calendarAccessTokenService = input.calendarAccessTokenService;
    this.googleCalendarEventsClient = input.googleCalendarEventsClient;
    this.dayAndTimeRepository = input.dayAndTimeRepository;
    this.clockClient = input.clockClient;
    this.loggerClient = input.loggerClient;
  }

  async readEvents(): Promise<CalendarEventsRead> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);

    if (connection !== undefined) {
      const calendars = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);
      const readAt = this.clockClient.now();
      const reads = await this.readFromGoogle(connection, calendars, readAt);
      await this.calendarConnectionRepository.lockConnections(this.userId);
      await this.storeReads(reads, readAt);
    }

    return this.readStored();
  }

  async readDay({ date }: CalendarDay): Promise<CalendarDayRead> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);

    if (connection === undefined) {
      return { events: [] };
    }

    const calendars = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);
    const window = toCalendarDayWindow(date);
    const reads = await this.listGoogleEvents(connection, calendars, window);

    if (reads.length < calendars.length) {
      throw new CalendarNotReadError();
    }

    return { events: toDistinctEvents(reads) };
  }

  async chooseBlocksCalendars(chosen: GoogleCalendar[]): Promise<void> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);

    if (connection === undefined) {
      return;
    }

    const earlier = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);
    const added = chosen.filter(({ id }) => !earlier.some(calendar => calendar.id === id));
    const readAt = this.clockClient.now();
    const reads = await this.readFromGoogle(connection, added, readAt);
    const [locked] = await this.calendarConnectionRepository.lockConnections(this.userId);

    if (locked === undefined) {
      return;
    }

    await this.blocksCalendarRepository.replaceBlocksCalendars(this.userId, chosen);
    await this.storeReads(reads, readAt);
  }

  private async storeReads(reads: GoogleEventsRead[], readAt: Date): Promise<void> {
    const calendars = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);

    for (const { calendarId, events } of reads) {
      const stored = calendars.find(calendar => calendar.id === calendarId);
      const isNewest = (stored?.lastReadAt?.getTime() ?? 0) <= readAt.getTime();

      if (stored !== undefined && isNewest) {
        const { userId } = this;
        await this.calendarEventRepository.replaceEvents({ userId, calendarId, events });
        await this.blocksCalendarRepository.saveLastReadAt({
          userId,
          calendarId,
          lastReadAt: readAt,
        });
      }
    }
  }

  private async readFromGoogle(
    connection: CalendarConnection,
    calendars: GoogleCalendar[],
    readAt: Date
  ): Promise<GoogleEventsRead[]> {
    const versions = await this.dayAndTimeRepository.findHistory(this.userId);
    const history = toDayAndTimeHistory(versions, 'UTC');
    const timeZone = history.at(-1)?.timeZone ?? 'UTC';
    const daysAhead = await this.calendarSettingsRepository.findDaysAhead(this.userId);
    const window = toCalendarReadWindow({ now: readAt.toISOString(), timeZone, daysAhead });
    return this.listGoogleEvents(connection, calendars, window);
  }

  private async listGoogleEvents(
    { encryptedRefreshToken }: CalendarConnection,
    calendars: GoogleCalendar[],
    window: CalendarReadWindow
  ): Promise<GoogleEventsRead[]> {
    if (calendars.length === 0) {
      return [];
    }

    try {
      const accessToken =
        await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
      const answers = calendars.map(({ id }) =>
        this.listCalendarEvents({ accessToken, calendarId: id, ...window })
      );
      const reads = await Promise.all(answers);
      return reads.flat();
    } catch (error) {
      this.reportFailedRead(error);
      return [];
    }
  }

  private async listCalendarEvents(
    request: CalendarEventsReadRequest
  ): Promise<GoogleEventsRead[]> {
    try {
      const events = await this.googleCalendarEventsClient.listEvents(request);
      return [{ calendarId: request.calendarId, events }];
    } catch (error) {
      this.reportFailedRead(error);
      return [];
    }
  }

  private reportFailedRead(error: unknown): void {
    if (error instanceof CalendarNotConfiguredError) {
      return;
    }

    if (error instanceof GoogleGrantRejectedError || error instanceof StoredTokenUnreadableError) {
      this.loggerClient.warn('Google Calendar events were not read: the connection needs renewal');
      return;
    }

    if (error instanceof GoogleRequestError || error instanceof GoogleClientRefusedError) {
      this.loggerClient.error(error, 'Google Calendar events were not read');
      return;
    }

    throw error;
  }

  private async readStored(): Promise<CalendarEventsRead> {
    const calendars = await this.blocksCalendarRepository.listBlocksCalendars(this.userId);
    const events = await this.calendarEventRepository.listEvents(this.userId);
    const daysAhead = await this.calendarSettingsRepository.findDaysAhead(this.userId);
    const blocksCalendarReads = calendars.map(({ id, lastReadAt }) => ({
      id,
      lastReadAt: lastReadAt?.toISOString() ?? null,
    }));
    const readTimes = blocksCalendarReads.flatMap(({ lastReadAt }) => lastReadAt ?? []);
    const [oldestReadAt = null] = readTimes.sort();
    const lastReadAt = readTimes.length === calendars.length ? oldestReadAt : null;
    return { events, lastReadAt, blocksCalendarReads, daysAhead };
  }
}

function toDistinctEvents(reads: GoogleEventsRead[]): CalendarEvent[] {
  const events = new Map<string, CalendarEvent>();

  for (const event of reads.flatMap(read => read.events)) {
    const earlier = events.get(event.googleEventId);

    if (earlier === undefined || earlier.title === '') {
      events.set(event.googleEventId, event);
    }
  }

  return [...events.values()];
}
