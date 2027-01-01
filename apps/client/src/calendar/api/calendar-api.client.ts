import { ORPCError } from '@orpc/client';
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

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { CalendarApiClientInput } from '../calendar.domain';

export class CalendarApiClient implements CalendarApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: CalendarApiClientInput) {
    this.serverConnection = serverConnection;
  }

  findCalendarStatus(signal: AbortSignal): Promise<CalendarStatus> {
    return this.serverConnection.rpc.calendar.status({}, { signal });
  }

  startCalendarConnection(signal: AbortSignal): Promise<CalendarConnectionStart> {
    return this.serverConnection.rpc.calendar.startConnection({}, { signal });
  }

  disconnectCalendar(signal: AbortSignal): Promise<CalendarStatus> {
    return this.serverConnection.rpc.calendar.disconnect({}, { signal });
  }

  async chooseBlocksCalendars(
    request: ChooseBlocksCalendarsRequest,
    signal: AbortSignal
  ): Promise<ChooseBlocksCalendarsResult> {
    try {
      const status = await this.serverConnection.rpc.calendar.chooseBlocksCalendars(request, {
        signal,
      });
      return { type: 'chosen', status };
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'NOT_FOUND') {
        return { type: 'calendarMissing' };
      }

      throw error;
    }
  }

  saveReadAhead(readAhead: ReadAhead, signal: AbortSignal): Promise<ReadAhead> {
    return this.serverConnection.rpc.calendar.saveReadAhead(readAhead, { signal });
  }

  readEvents(): Promise<CalendarEventsRead> {
    return this.serverConnection.rpc.calendar.readEvents({});
  }

  readDay(day: CalendarDay, signal: AbortSignal): Promise<CalendarDayRead> {
    return this.serverConnection.rpc.calendar.readDay(day, { signal });
  }
}
