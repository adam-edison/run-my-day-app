import type { Block } from '@run-my-day/core/block';
import type { CalendarEvent } from '@run-my-day/core/calendar';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { screen } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { DeviceDataFake } from '../../_fakes/device-data/device-data.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createRoutineClients } from '../routine/routine-editor';

interface ScheduleItems {
  now?: string;
  daysAhead?: number;
  blocks?: Block[];
  routines?: Routine[];
  tasks?: Task[];
  taskViews?: TaskView[];
  events?: CalendarEvent[];
  session?: SessionFake;
}

export function toReadCalendar(
  events: CalendarEvent[],
  lastReadAt: string,
  daysAhead = 2
): CalendarApiFake {
  const blocksCalendar = { id: 'blocks', name: 'Blocks' };
  const calendarApi = new CalendarApiFake({
    state: 'connected',
    daysAhead,
    calendars: [blocksCalendar],
    blocksCalendars: [{ ...blocksCalendar, lastReadAt }],
  });
  calendarApi.events = events;
  return calendarApi;
}

export function createSchedule({
  now = '2026-12-28T06:00',
  daysAhead,
  blocks = [],
  routines = [],
  tasks = [],
  taskViews = [],
  events = [],
  session = new SessionFake('signed-in'),
}: ScheduleItems) {
  const clock = {
    moment: `${now}:00.000Z`,
    now(): Date {
      return new Date(this.moment);
    },
  };
  const blockApi = new BlockApiFake(blocks);
  const calendarApi = toReadCalendar(events, clock.moment, daysAhead);
  const deviceData = new DeviceDataFake();
  const { clients } = createRoutineClients(routines, tasks, {
    blockApi,
    calendarApi,
    clock,
    taskViewApi: new TaskViewApiFake(taskViews),
    deviceTimeZone: new DeviceTimeZoneFake('UTC'),
    session,
  });
  return { clients: { ...clients, deviceData }, blockApi, calendarApi, deviceData, clock };
}

export async function openSchedule(items: ScheduleItems, address = '/schedule') {
  const schedule = createSchedule(items);
  await openSignedInScreens(schedule.clients, address);
  return schedule;
}

export function readScheduleRows(title: string): string[] {
  const rows = screen
    .getByLabelText(title)
    .queryAll(({ props }) => props.role === 'link' || props.role === 'listitem');
  return rows.flatMap(({ props }) => {
    const label = (props['aria-label'] ?? props.accessibilityLabel) as string | undefined;
    return label === undefined ? [] : [label];
  });
}
