import type { CalendarConnectionStart, CalendarStatus } from '@run-my-day/core/calendar';
import type { CalendarApiInterface } from '@run-my-day/core/calendar-screen';

export const FAKE_AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth?state=fake';

export class CalendarApiFake implements CalendarApiInterface {
  status: CalendarStatus;
  failsStart = false;
  failsDisconnect = false;
  disconnectCount = 0;

  constructor(status: CalendarStatus = { state: 'notConnected' }) {
    this.status = status;
  }

  async findCalendarStatus(): Promise<CalendarStatus> {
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
}
