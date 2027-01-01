import type {
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
  CalendarStatus,
  ChooseBlocksCalendarsRequest,
  ReadAhead,
} from '@run-my-day/core/calendar';
import type {
  CalendarApiInterface,
  ChooseBlocksCalendarsResult,
} from '@run-my-day/core/calendar-screen';
import type { CalendarEventsApiInterface } from '@run-my-day/core/day-timeline';

export const FAKE_AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth?state=fake';

export class CalendarApiFake implements CalendarApiInterface, CalendarEventsApiInterface {
  status: CalendarStatus;
  failsStatus = false;
  failsStart = false;
  failsDisconnect = false;
  failsChoose = false;
  failsReadAhead = false;
  losesReadAheadAnswer = false;
  disconnectCount = 0;
  readCount = 0;
  failsRead = false;
  events: CalendarEvent[] = [];
  dayEvents: CalendarEvent[] | null = null;
  readonly readDates: string[] = [];
  private heldRead: Promise<CalendarEventsRead> | null = null;
  private readonly heldReadAnswers: ((read: CalendarEventsRead) => void)[] = [];
  readonly savedChoices: string[][] = [];
  readonly savedDaysAhead: number[] = [];

  constructor(status: CalendarStatus = { state: 'notConnected' }) {
    this.status = status;
  }

  async findCalendarStatus(): Promise<CalendarStatus> {
    if (this.failsStatus) {
      throw new Error('The server did not answer');
    }

    return this.status;
  }

  async startCalendarConnection(): Promise<CalendarConnectionStart> {
    if (this.failsStart) {
      throw new Error('The server did not answer');
    }

    return { authorizationUrl: FAKE_AUTHORIZATION_URL };
  }

  async disconnectCalendar(): Promise<CalendarStatus> {
    if (this.failsDisconnect) {
      throw new Error('The server did not answer');
    }

    this.disconnectCount += 1;
    this.status = { state: 'notConnected' };
    return this.status;
  }

  async chooseBlocksCalendars({
    calendarIds,
  }: ChooseBlocksCalendarsRequest): Promise<ChooseBlocksCalendarsResult> {
    if (this.failsChoose) {
      throw new Error('The server did not answer');
    }

    if (this.status.state !== 'connected') {
      return { type: 'chosen', status: this.status };
    }

    const earlier = this.status.blocksCalendars;
    const unread = this.status.calendars
      .filter(({ id }) => !earlier.some(calendar => calendar.id === id))
      .map(calendar => ({ ...calendar, lastReadAt: null }));
    const blocksCalendars = [...earlier, ...unread].filter(({ id }) => calendarIds.includes(id));

    if (blocksCalendars.length < calendarIds.length) {
      return { type: 'calendarMissing' };
    }

    this.savedChoices.push(calendarIds);
    this.status = { ...this.status, blocksCalendars };
    return { type: 'chosen', status: this.status };
  }

  async saveReadAhead(readAhead: ReadAhead): Promise<ReadAhead> {
    if (this.failsReadAhead) {
      throw new Error('The server did not answer');
    }

    this.savedDaysAhead.push(readAhead.daysAhead);

    if ('daysAhead' in this.status) {
      this.status = { ...this.status, daysAhead: readAhead.daysAhead };
    }

    if (this.losesReadAheadAnswer) {
      throw new Error('The answer of the server got lost');
    }

    return readAhead;
  }

  holdRead(): void {
    this.heldRead = new Promise(resolve => {
      this.heldReadAnswers.push(resolve);
    });
  }

  finishHeldRead(read: CalendarEventsRead): void {
    for (const answer of this.heldReadAnswers) {
      answer(read);
    }
  }

  async readEvents(): Promise<CalendarEventsRead> {
    this.readCount += 1;

    if (this.heldRead !== null) {
      return this.heldRead;
    }

    return this.findEvents();
  }

  async readDay({ date }: CalendarDay): Promise<CalendarDayRead> {
    this.readDates.push(date);

    if (this.failsRead) {
      throw new Error('The server did not answer');
    }

    return { events: this.dayEvents ?? this.events };
  }

  async findEvents(): Promise<CalendarEventsRead> {
    if (this.failsRead) {
      throw new Error('The server did not answer');
    }

    const blocksCalendars = this.status.state === 'connected' ? this.status.blocksCalendars : [];
    return {
      events: this.events,
      lastReadAt: blocksCalendars[0]?.lastReadAt ?? null,
      blocksCalendarReads: blocksCalendars.map(({ id, lastReadAt }) => ({ id, lastReadAt })),
      daysAhead: 'daysAhead' in this.status ? this.status.daysAhead : 2,
    };
  }
}
