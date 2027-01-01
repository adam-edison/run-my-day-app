import type {
  CalendarConnectionStart,
  CalendarDay,
  CalendarDayRead,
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

import { whenAborted } from '../abort.helpers';
import type { DeviceCalendarClientInput, OpenCalendarRead } from '../device-calendar.domain';
import type { DeviceDatabase, DeviceDataInterface } from '../device-data.domain';
import { deviceCalendarRead } from '../device-data.schema';

export class DeviceCalendarClient implements CalendarApiInterface, CalendarEventsApiInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly serverApi: CalendarApiInterface;
  private openRead: OpenCalendarRead | null = null;
  private openChoice: Promise<ChooseBlocksCalendarsResult> | null = null;
  private newestChoice: ChooseBlocksCalendarsRequest = { calendarIds: [] };
  private lastReadNumber = 0;

  constructor({ deviceData, serverApi }: DeviceCalendarClientInput) {
    this.deviceData = deviceData;
    this.serverApi = serverApi;
  }

  findCalendarStatus(signal: AbortSignal): Promise<CalendarStatus> {
    return this.serverApi.findCalendarStatus(signal);
  }

  startCalendarConnection(signal: AbortSignal): Promise<CalendarConnectionStart> {
    return this.serverApi.startCalendarConnection(signal);
  }

  async disconnectCalendar(): Promise<CalendarStatus> {
    const status = await this.serverApi.disconnectCalendar(new AbortController().signal);
    this.deviceData.notify('calendarDisconnected');
    await this.replaceSavedRead();
    return status;
  }

  chooseBlocksCalendars(
    request: ChooseBlocksCalendarsRequest
  ): Promise<ChooseBlocksCalendarsResult> {
    this.newestChoice = request;
    this.openChoice ??= this.saveNewestChoice().finally(() => {
      this.openChoice = null;
    });
    return this.openChoice;
  }

  saveReadAhead(readAhead: ReadAhead, signal: AbortSignal): Promise<ReadAhead> {
    return this.serverApi.saveReadAhead(readAhead, signal);
  }

  async readEvents(): Promise<CalendarEventsRead> {
    const { database } = await this.deviceData.whenOpen();
    return this.shareRead(database);
  }

  readDay(day: CalendarDay, signal: AbortSignal): Promise<CalendarDayRead> {
    return this.serverApi.readDay(day, signal);
  }

  async findEvents(signal = new AbortController().signal): Promise<CalendarEventsRead> {
    const { database } = await this.deviceData.whenOpen();
    const saved = database.select().from(deviceCalendarRead).get();
    return saved?.read ?? Promise.race([this.shareRead(database), whenAborted(signal)]);
  }

  private async saveNewestChoice(): Promise<ChooseBlocksCalendarsResult> {
    const choice = this.newestChoice;
    const { signal } = new AbortController();
    const result = await this.serverApi.chooseBlocksCalendars(choice, signal);

    if (result.type === 'chosen') {
      await this.replaceSavedRead();
    }

    return choice === this.newestChoice ? result : this.saveNewestChoice();
  }

  private async replaceSavedRead(): Promise<void> {
    this.lastReadNumber += 1;
    this.openRead = null;
    const { database } = await this.deviceData.whenOpen();
    database.delete(deviceCalendarRead).run();
    void this.readEvents().catch(() => undefined);
  }

  private shareRead(database: DeviceDatabase): Promise<CalendarEventsRead> {
    if (this.openRead?.database !== database) {
      this.openRead = { database, answer: this.requestRead(database) };
    }

    return this.openRead.answer;
  }

  private async requestRead(database: DeviceDatabase): Promise<CalendarEventsRead> {
    this.lastReadNumber += 1;
    const readNumber = this.lastReadNumber;

    try {
      const read = await this.serverApi.readEvents();
      const { database: openDatabase } = await this.deviceData.whenOpen();

      if (readNumber === this.lastReadNumber && openDatabase === database) {
        saveRead(database, read);
        this.deviceData.notify('calendarRead');
      }

      return read;
    } finally {
      if (readNumber === this.lastReadNumber) {
        this.openRead = null;
      }
    }
  }
}

function saveRead(database: DeviceDatabase, read: CalendarEventsRead): void {
  database.transaction(transaction => {
    transaction.delete(deviceCalendarRead).run();
    transaction.insert(deviceCalendarRead).values({ read }).run();
  });
}
