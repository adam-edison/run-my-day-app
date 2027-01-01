import { randomUUID } from 'node:crypto';

import type { Block } from '@run-my-day/core/block';
import type { CalendarEvent } from '@run-my-day/core/calendar';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { fireEvent, screen, within } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { createRoutineClients } from '../routine/routine-editor';

interface SavedItems {
  blocks?: Block[];
  routines?: Routine[];
  tasks?: Task[];
  taskViews?: TaskView[];
  events?: CalendarEvent[];
  calendarStatus?: CalendarApiFake['status'];
}

export function toBlock(name: string, fields: Partial<Block> = {}): Block {
  return {
    id: randomUUID(),
    createdAt: '2026-12-20T08:00:00.000Z',
    name,
    isArchived: false,
    bufferMinutes: 0,
    isRepeating: false,
    entries: [],
    ...fields,
  };
}

export async function openBlockPages(
  initialUrl: string,
  { blocks = [], routines = [], tasks = [], taskViews = [], events = [], ...saved }: SavedItems = {}
) {
  const blockApi = new BlockApiFake(blocks);
  const calendarApi = new CalendarApiFake();
  calendarApi.events = events;
  calendarApi.status = saved.calendarStatus ?? calendarApi.status;
  const { clients } = createRoutineClients(routines, tasks, {
    blockApi,
    calendarApi,
    taskViewApi: new TaskViewApiFake(taskViews),
    clock: new ClockClientFake(new Date('2026-12-28T06:00:00.000Z')),
    deviceTimeZone: new DeviceTimeZoneFake('UTC'),
    session: new SessionFake('signed-in'),
  });
  await openSignedInScreens(clients, initialUrl);
  return { blockApi };
}

export function readBlockRows(): string[] {
  const list = within(screen.getByLabelText('Blocks'));
  return list.getAllByRole('link').map(link => link.props.accessibilityLabel as string);
}

export function readBlockEntries(): string[] {
  const list = within(screen.getByLabelText('In this block'));
  return list
    .getAllByRole('button', { name: /^(?!Move )/ })
    .map(row => row.props.accessibilityLabel as string);
}

export async function pressKey(key: string): Promise<void> {
  const field = screen.getByPlaceholderText('00h 00m 00s');
  await fireEvent(field, 'keyPress', { nativeEvent: { key }, preventDefault: () => undefined });
}
