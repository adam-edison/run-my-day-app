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
import type {
  CalendarAccessTokenServiceInterface,
  CalendarConnectionRepositoryInterface,
  CalendarEventRepositoryInterface,
  CalendarEventsReadServiceInput,
  CalendarEventsReadServiceInterface,
  CalendarSettingsRepositoryInterface,
  GoogleCalendarEventsClientInterface,
  GoogleEventsRead,
  StoredCalendarConnection,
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
    const blocksCalendar = connection?.blocksCalendar ?? null;

    if (connection !== undefined && blocksCalendar !== null) {
      const [read] = await this.readFromGoogle(connection, blocksCalendar.id);
      await this.storeCurrentRead(blocksCalendar.id, read);
    }

    return this.readStored();
  }

  async readDay({ date }: CalendarDay): Promise<CalendarDayRead> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);
    const blocksCalendar = connection?.blocksCalendar ?? null;

    if (connection === undefined || blocksCalendar === null) {
      return { events: [] };
    }

    const window = toCalendarDayWindow(date);
    const [events] = await this.listGoogleEvents(connection, blocksCalendar.id, window);

    if (events === undefined) {
      throw new CalendarNotReadError();
    }

    return { events };
  }

  async chooseBlocksCalendar(blocksCalendar: GoogleCalendar): Promise<void> {
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);

    if (connection === undefined) {
      return;
    }

    const [read] = await this.readFromGoogle(connection, blocksCalendar.id);
    const [locked] = await this.calendarConnectionRepository.lockConnections(this.userId);

    if (locked === undefined) {
      return;
    }

    await this.calendarConnectionRepository.saveBlocksCalendar({
      userId: this.userId,
      blocksCalendar,
    });

    if (read !== undefined) {
      await this.storeRead(read);
    } else if (locked.blocksCalendar?.id !== blocksCalendar.id) {
      await this.storeRead({ events: [], readAt: null });
    }
  }

  private async storeCurrentRead(
    calendarId: string,
    read: GoogleEventsRead | undefined
  ): Promise<void> {
    if (read === undefined) {
      return;
    }

    const [locked] = await this.calendarConnectionRepository.lockConnections(this.userId);
    const isSameCalendar = locked?.blocksCalendar?.id === calendarId;
    const storedReadAt = locked?.lastReadAt?.getTime() ?? 0;

    if (isSameCalendar && storedReadAt <= read.readAt.getTime()) {
      await this.storeRead(read);
    }
  }

  private async storeRead({
    events,
    readAt,
  }: {
    events: CalendarEvent[];
    readAt: Date | null;
  }): Promise<void> {
    await this.calendarEventRepository.replaceEvents(this.userId, events);
    await this.calendarConnectionRepository.saveLastReadAt(this.userId, readAt);
  }

  private async readFromGoogle(
    connection: StoredCalendarConnection,
    calendarId: string
  ): Promise<GoogleEventsRead[]> {
    const readAt = this.clockClient.now();
    const versions = await this.dayAndTimeRepository.findHistory(this.userId);
    const history = toDayAndTimeHistory(versions, 'UTC');
    const timeZone = history.at(-1)?.timeZone ?? 'UTC';
    const daysAhead = await this.calendarSettingsRepository.findDaysAhead(this.userId);
    const window = toCalendarReadWindow({ now: readAt.toISOString(), timeZone, daysAhead });
    const reads = await this.listGoogleEvents(connection, calendarId, window);
    return reads.map(events => ({ events, readAt }));
  }

  private async listGoogleEvents(
    { encryptedRefreshToken }: StoredCalendarConnection,
    calendarId: string,
    window: CalendarReadWindow
  ): Promise<CalendarEvent[][]> {
    try {
      const accessToken =
        await this.calendarAccessTokenService.createAccessToken(encryptedRefreshToken);
      const events = await this.googleCalendarEventsClient.listEvents({
        accessToken,
        calendarId,
        ...window,
      });
      return [events];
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
    const [connection] = await this.calendarConnectionRepository.findConnections(this.userId);
    const events = await this.calendarEventRepository.listEvents(this.userId);
    const daysAhead = await this.calendarSettingsRepository.findDaysAhead(this.userId);
    return { events, lastReadAt: connection?.lastReadAt?.toISOString() ?? null, daysAhead };
  }
}
