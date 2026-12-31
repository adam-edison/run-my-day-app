import type { Block } from '@run-my-day/core/block';
import type { CalendarEvent } from '@run-my-day/core/calendar';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import { act } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app.domain';
import { ClockClient } from '../../../src/clock/api/clock.client';
import { DeviceCalendarClient } from '../../../src/device-data/api/device-calendar.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../authentication/app-routes';
import { toBlock } from '../block/block-pages';
import { createDeviceAppClients } from '../device-data/device-app-clients';
import { openDeviceDatabase } from '../device-data/device-database';
import { toMorningRoutine } from './signed-in-run';
import { passSeconds } from './timed-run';

interface BlockDayItems {
  tasks: Task[];
  routines?: Routine[];
  blocks: Block[];
  events: CalendarEvent[];
}

type MusicClients = Partial<Pick<AppClients, 'musicCatalog' | 'musicSound'>>;

export const morningBlockId = '6e1f2a3b-4c5d-4e6f-8a7b-9c0d1e2f3a4b';

export async function openBlockDay(
  address: string,
  items: BlockDayItems,
  music: MusicClients = {}
) {
  const server = new DeviceServerFake(items);
  const calendar = new CalendarApiFake();
  calendar.events = items.events;
  const database = await openDeviceDatabase();
  await openBlockApp(address, { server, calendar, database, music });
  return { server, calendar, database };
}

export async function openMorning(address: string, tasks: Task[], event: CalendarEvent) {
  const routine = toMorningRoutine(tasks);
  const blocks = [toMorningBlock(routine)];
  return openBlockDay(address, { tasks, routines: [routine], blocks, events: [event] });
}

export async function openMorningWithBuffer(tasks: Task[], event: CalendarEvent) {
  const routine = toMorningRoutine(tasks);
  const blocks = [{ ...toMorningBlock(routine), bufferMinutes: 1 }];
  return openBlockDay('/tasks', { tasks, routines: [routine], blocks, events: [event] });
}

export async function openBlockApp(
  address: string,
  {
    server,
    calendar,
    database,
    music = {},
  }: {
    server: DeviceServerFake;
    calendar: CalendarApiFake;
    database: DeviceDatabase;
    music?: MusicClients;
  }
): Promise<void> {
  const clients = createDeviceAppClients(database, server, new ClockClient());
  const { deviceData } = clients;
  const calendarApi = new DeviceCalendarClient({ deviceData, serverApi: calendar });
  await openSignedInScreens({ ...clients, ...music, calendarApi }, address);
  await passSeconds(2);
}

export async function noticeCalendarChange(
  { server, calendar }: { server: DeviceServerFake; calendar: CalendarApiFake },
  events: CalendarEvent[]
): Promise<void> {
  calendar.events = events;
  await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'calendar' }));
  await passSeconds(1);
}

function toMorningBlock(routine: Routine): Block {
  const entries = [{ id: '7f2a3b4c-5d6e-4f7a-9b8c-0d1e2f3a4b5c', routineId: routine.id }];
  return toBlock('Morning', { id: morningBlockId, entries });
}
