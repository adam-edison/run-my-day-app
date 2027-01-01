import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import type { Label } from '@run-my-day/core/label';
import type { Routine } from '@run-my-day/core/routine';
import type { LastTaskRun } from '@run-my-day/core/skipped-task';
import type { Task } from '@run-my-day/core/task';
import type { TaskListQuery } from '@run-my-day/core/task-screen';
import type { TaskView, TaskViewCondition, TaskViewQuery } from '@run-my-day/core/task-view';

import { DeviceRunClient } from '../../../src/device-data/api/device-run.client';
import { DeviceRoutineClient } from '../../../src/device-data/api/device-routine.client';
import { DeviceSpeechTextClient } from '../../../src/device-data/api/device-speech-text.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { DeviceTaskListClient } from '../../../src/device-data/api/device-task-list.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { deviceTask } from '../../../src/device-data/device-data.schema';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
  type StatementListener,
} from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

const migrationCountBeforeValues = 5;

export const newYorkVersion: DayAndTimeVersion = {
  effectiveFrom: '2026-01-01T00:00:00.000Z',
  dayStartsAt: '04:00',
  timeZoneMode: 'fixed',
  timeZone: 'America/New_York',
  firstDayOfWeek: 'monday',
};

export const everyTaskQuery: TaskListQuery = {
  view: null,
  search: '',
  areDoneAndCanceledShown: true,
  countedViews: [],
};

export function toOneConditionView(condition: Omit<TaskViewCondition, 'type'>): TaskViewQuery {
  const conditions = [{ type: 'condition' as const, ...condition }];
  return { filter: { type: 'group', match: 'all', conditions }, sorts: [] };
}

export async function openDeviceTaskList({
  tasks = [],
  routines = [],
  taskViews = [],
  labels = [],
  lastTaskRuns = [],
  now = '2026-12-18T15:00:00.000Z',
  onStatement,
}: {
  tasks?: Task[];
  routines?: Routine[];
  taskViews?: TaskView[];
  labels?: Label[];
  lastTaskRuns?: LastTaskRun[];
  now?: string;
  onStatement?: StatementListener;
}) {
  const database = await openDeviceDatabase(onStatement);
  const device = createDeviceTaskList(database, now);
  const history = [newYorkVersion];
  device.store.replaceWithServerCopy({
    tasks,
    routines,
    taskViews,
    playlists: [],
    blocks: [],
    labels,
    ownSounds: [],
    lastTaskRuns,
    playedTracks: [],
    history,
    announcementSettings: { announcesFreeTime: true },
    defaultSound: { sound: 'correct' },
    loadedAt: now,
  });
  return device;
}

export async function openUpdatedDeviceTaskList(tasks: Task[]) {
  const database = createDeviceDatabase();
  await migrateDeviceDatabase(database, migrationCountBeforeValues);
  const rows = tasks.map((task, position) => ({ id: task.id, position, task }));
  database.insert(deviceTask).values(rows).run();
  await migrateDeviceDatabase(database);
  return createDeviceTaskList(database, '2026-12-18T15:00:00.000Z');
}

export async function searchTitles(
  taskList: DeviceTaskListClient,
  search: string
): Promise<string[]> {
  const { signal } = new AbortController();
  const range = { start: 0, end: 100 };
  const page = await taskList.readTaskList({ ...everyTaskQuery, search }, range, signal);
  return page.tasks.map(task => task.title);
}

function createDeviceTaskList(database: DeviceDatabase, now: string) {
  const clock = {
    moment: now,
    now(): Date {
      return new Date(this.moment);
    },
  };
  const momentSource = { clock, deviceTimeZone: new DeviceTimeZoneFake('America/New_York') };
  const deviceData = createOpenDeviceData(database, momentSource);
  const deviceLoader = createOpenDeviceLoader(deviceData, () => undefined);
  const taskList = new DeviceTaskListClient({ deviceLoader, ...momentSource });
  const speechTextApi = new DeviceSpeechTextClient({ deviceLoader, ...momentSource });
  const routineApi = new DeviceRoutineClient({ deviceLoader, ids: new IdClientFake(), clock });
  const taskViewApi = new DeviceTaskViewClient({ deviceLoader, ids: new IdClientFake(), clock });
  const store = new DeviceStoreClient(database, momentSource);
  const runs = new DeviceRunClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { taskList, runs, speechTextApi, routineApi, taskViewApi, store, clock };
}
