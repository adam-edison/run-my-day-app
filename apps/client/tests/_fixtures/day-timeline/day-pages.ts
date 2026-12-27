import { screen } from '@testing-library/react-native';
import type { CalendarEvent } from '@run-my-day/core/calendar';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openTasks } from '../task/task-routes';

export function timed(title: string, startsAt: string, endsAt: string): CalendarEvent {
  return {
    kind: 'timed',
    googleEventId: title,
    title,
    startsAt: `${startsAt}:00.000Z`,
    endsAt: `${endsAt}:00.000Z`,
  };
}

export async function openDayPage(address: '/' | '/day', now: string, events: CalendarEvent[]) {
  const calendarApi = new CalendarApiFake();
  calendarApi.events = events;
  const clients = createAppClientsFake({
    calendarApi,
    clock: new ClockClientFake(new Date(`${now}:00.000Z`)),
    deviceTimeZone: new DeviceTimeZoneFake('UTC'),
  });
  await openTasks(clients, address);
  return { calendarApi, clients };
}

export function getDayRows(day: string) {
  const list = screen.getByLabelText(day);
  return list.queryAll(element => element.props.role === 'listitem');
}
