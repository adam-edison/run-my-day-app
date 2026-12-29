import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import type { CalendarApiInterface } from '@run-my-day/core/calendar-screen';

import type { DeviceDatabase, DeviceDataInterface } from './device-data.domain';

export interface DeviceCalendarClientInput {
  deviceData: DeviceDataInterface;
  serverApi: CalendarApiInterface;
}

export interface OpenCalendarRead {
  database: DeviceDatabase;
  answer: Promise<CalendarEventsRead>;
}
