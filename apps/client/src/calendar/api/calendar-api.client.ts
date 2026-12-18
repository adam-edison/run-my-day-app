import type { CalendarConnectionStart, CalendarStatus } from '@run-my-day/core/calendar';
import type { CalendarApiInterface } from '@run-my-day/core/calendar-screen';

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
}
