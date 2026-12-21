import { ORPCError } from '@orpc/client';
import type {
  CalendarConnectionStart,
  CalendarEventsRead,
  CalendarStatus,
  ChooseBlocksCalendarRequest,
} from '@run-my-day/core/calendar';
import type {
  CalendarApiInterface,
  ChooseBlocksCalendarResult,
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

  async chooseBlocksCalendar(
    request: ChooseBlocksCalendarRequest,
    signal: AbortSignal
  ): Promise<ChooseBlocksCalendarResult> {
    try {
      const status = await this.serverConnection.rpc.calendar.chooseBlocksCalendar(request, {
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

  readEvents(): Promise<CalendarEventsRead> {
    return this.serverConnection.rpc.calendar.readEvents({});
  }
}
