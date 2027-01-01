import { describe, expect, it } from 'vitest';

import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { deviceMomentSource } from '../../_fixtures/device-data/open-device-data';

const vitaminsId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22';
const loadedAt = '2026-12-17T08:00:00.000Z';

describe('server copy in the device store on SQLite', () => {
  it('writes a large server copy in batches instead of one statement for each task', async () => {
    let executed = 0;
    const database = await openDeviceDatabase(() => {
      executed += 1;
    });
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const tasks = Array.from({ length: 3000 }, (_, index) =>
      toDeviceTask(`task-${String(index).padStart(4, '0')}`, `Task ${index + 1}`)
    );
    executed = 0;

    store.replaceWithServerCopy({
      tasks,
      routines: [],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' } as const,
      loadedAt,
    });

    expect(executed).toBeLessThan(100);
    expect(store.readTasks()).toHaveLength(tasks.length);
  });

  it('writes one task when one of 500 tasks in the server copy is different', async () => {
    const statements: string[] = [];
    const database = await openDeviceDatabase(statement => statements.push(statement));
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const tasks = Array.from({ length: 500 }, (_, index) =>
      toDeviceTask(`task-${String(index).padStart(4, '0')}`, `Task ${index + 1}`)
    );
    const rest = {
      routines: [],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' } as const,
      loadedAt,
    };
    store.replaceWithServerCopy({ ...rest, tasks });
    statements.length = 0;

    const changed = tasks.map((task, index) => (index === 7 ? { ...task, title: 'Shower' } : task));
    store.replaceWithServerCopy({ ...rest, tasks: changed });

    const taskWrites = statements.filter(text =>
      /^(insert into|update|delete from) "task" /.test(text)
    );
    expect(taskWrites).toHaveLength(1);
    expect(store.readTasks().map(task => task.title)).toEqual(changed.map(task => task.title));
  });

  it('follows the order of the server copy when a task moved, came, or went', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const rest = {
      routines: [],
      taskViews: [],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' } as const,
      loadedAt,
    };
    const vitamins = toDeviceTask(vitaminsId, 'Vitamins');
    const rent = toDeviceTask(rentId, 'Pay rent');
    const dishes = toDeviceTask('task-dishes', 'Dishes');
    store.replaceWithServerCopy({ ...rest, tasks: [vitamins, rent] });

    store.replaceWithServerCopy({ ...rest, tasks: [rent, vitamins] });
    const afterMove = store.readTasks().map(task => task.title);
    store.replaceWithServerCopy({ ...rest, tasks: [rent, dishes, vitamins] });
    const afterNewTask = store.readTasks().map(task => task.title);
    store.replaceWithServerCopy({ ...rest, tasks: [dishes, vitamins] });

    expect(afterMove).toEqual(['Pay rent', 'Vitamins']);
    expect(afterNewTask).toEqual(['Pay rent', 'Dishes', 'Vitamins']);
    expect(store.readTasks().map(task => task.title)).toEqual(['Dishes', 'Vitamins']);
  });
});
