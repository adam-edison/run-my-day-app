import type { CalendarEvent } from '@run-my-day/core/calendar';

import { DeviceCalendarClient } from '../../../src/device-data/api/device-calendar.client';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData } from './open-device-data';

export async function openDeviceCalendar(events: CalendarEvent[] = []) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const server = new CalendarApiFake({
    state: 'connected',
    daysAhead: 2,
    lastReadAt: '2026-12-23T08:00:00.000Z',
    calendars: [
      { id: 'blocks', name: 'Blocks' },
      { id: 'other', name: 'Other' },
    ],
    blocksCalendar: { id: 'blocks', name: 'Blocks' },
  });
  server.events = events;
  return {
    calendar: new DeviceCalendarClient({ deviceData, serverApi: server }),
    server,
    deviceData,
  };
}

export function toTimedEvent(title: string, startsAt: string, endsAt: string): CalendarEvent {
  return { kind: 'timed', googleEventId: `${title} ${startsAt}`, title, startsAt, endsAt };
}
