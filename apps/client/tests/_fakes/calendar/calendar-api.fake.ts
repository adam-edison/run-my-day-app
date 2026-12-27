import type {
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
  CalendarEvent,
  CalendarEventsRead,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
  ReadAhead,
} from '@run-my-day/core/calendar';
import type {
  CalendarApiInterface,
  ChooseBlocksCalendarResult,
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
  readonly chosenCalendarIds: string[] = [];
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

  async chooseBlocksCalendar({
    calendarId,
  }: ChooseBlocksCalendarRequest): Promise<ChooseBlocksCalendarResult> {
    if (this.failsChoose) {
      throw new Error('The server did not answer');
    }

    if (this.status.state !== 'connected') {
      return { type: 'chosen', status: this.status };
    }

    const blocksCalendar = this.status.calendars.find(calendar => calendar.id === calendarId);

    if (blocksCalendar === undefined) {
      return { type: 'calendarMissing' };
    }

    this.chosenCalendarIds.push(calendarId);
    this.status = { ...this.status, blocksCalendar };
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

    return {
      events: this.events,
      lastReadAt: this.status.state === 'connected' ? this.status.lastReadAt : null,
      daysAhead: 'daysAhead' in this.status ? this.status.daysAhead : 2,
    };
  }
}
