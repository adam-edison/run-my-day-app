import type {
  CalendarConnectionStart,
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

import type {
  DeviceCalendarClientInput,
  DeviceDatabase,
  DeviceDataInterface,
} from '../device-data.domain';
import { deviceCalendarRead } from '../device-data.schema';

export class DeviceCalendarClient implements CalendarApiInterface, CalendarEventsApiInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly serverApi: CalendarApiInterface;
  private openRead: Promise<CalendarEventsRead> | null = null;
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

  async disconnectCalendar(signal: AbortSignal): Promise<CalendarStatus> {
    const status = await this.serverApi.disconnectCalendar(signal);
    await this.replaceSavedRead();
    return status;
  }

  async chooseBlocksCalendar(
    request: ChooseBlocksCalendarRequest,
    signal: AbortSignal
  ): Promise<ChooseBlocksCalendarResult> {
    const result = await this.serverApi.chooseBlocksCalendar(request, signal);

    if (result.type === 'chosen') {
      await this.replaceSavedRead();
    }

    return result;
  }

  saveReadAhead(readAhead: ReadAhead, signal: AbortSignal): Promise<ReadAhead> {
    return this.serverApi.saveReadAhead(readAhead, signal);
  }

  readEvents(): Promise<CalendarEventsRead> {
    this.openRead ??= this.requestRead();
    return this.openRead;
  }

  async findEvents(): Promise<CalendarEventsRead> {
    const { database } = await this.deviceData.whenOpen();
    const saved = database.select().from(deviceCalendarRead).get();
    return saved?.read ?? this.readEvents();
  }

  private async replaceSavedRead(): Promise<void> {
    this.lastReadNumber += 1;
    this.openRead = null;
    const { database } = await this.deviceData.whenOpen();
    database.delete(deviceCalendarRead).run();
    void this.readEvents().catch(() => undefined);
  }

  private async requestRead(): Promise<CalendarEventsRead> {
    this.lastReadNumber += 1;
    const readNumber = this.lastReadNumber;

    try {
      const { database } = await this.deviceData.whenOpen();
      const read = await this.serverApi.readEvents();

      if (readNumber === this.lastReadNumber) {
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
