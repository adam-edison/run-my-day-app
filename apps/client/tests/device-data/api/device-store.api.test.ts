import { describe, expect, it } from 'vitest';

import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';
import { deviceMomentSource } from '../../_fixtures/device-data/open-device-data';

const vitaminsId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22';
const loadedAt = '2026-12-17T08:00:00.000Z';

describe('device store on SQLite', () => {
  it('keeps the device copy while a saved change waits to be sent', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const entry = toSaveEntry('c1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins'), { entry, itemId: vitaminsId });

    const replacement = store.replaceWithServerCopy({
      tasks: [toDeviceTask(rentId, 'Pay rent')],
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
      loadedAt,
    });

    expect(replacement).toBe('keptForQueuedChanges');
    expect(store.readTasks().map(task => task.title)).toEqual(['Vitamins']);
    expect(store.hasLoaded()).toBe(false);
  });

  it('takes the server copy and keeps the device version of a task whose save was refused', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const outbox = new DeviceOutboxClient(database);
    const entry = toSaveEntry('d1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins daily'), { entry, itemId: vitaminsId });
    outbox.refuseEntry(entry, 'endCountBelowCompletions');

    const replacement = store.replaceWithServerCopy({
      tasks: [toDeviceTask(vitaminsId, 'Vitamins'), toDeviceTask(rentId, 'Pay rent')],
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
      loadedAt,
    });

    expect(replacement).toBe('replaced');
    expect(store.readTasks().map(task => task.title)).toEqual(['Vitamins daily', 'Pay rent']);
    expect(store.hasLoaded()).toBe(true);
  });

  it('sends the refused saves of a task again when the task is saved once more', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const outbox = new DeviceOutboxClient(database);
    const refused = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    const other = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000002', rentId, 'Pay rent');
    const next = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000003', vitaminsId, 'Vitamins!');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins'), { entry: refused, itemId: vitaminsId });
    store.saveTask(toDeviceTask(rentId, 'Pay rent'), { entry: other, itemId: rentId });
    outbox.refuseEntry(refused, 'endCountBelowCompletions');
    outbox.refuseEntry(other, 'taskLocked');

    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins!'), { entry: next, itemId: vitaminsId });

    expect(outbox.readQueuedEntries().map(queued => queued.id)).toEqual([refused.id, next.id]);
    expect(outbox.readRefusals(rentId)).toEqual(['taskLocked']);
  });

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
      playedTracks: [],
      labels: [],
      history: [],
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
      playedTracks: [],
      labels: [],
      history: [],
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

  it('asks the database only once whether the data is loaded', async () => {
    let executed = 0;
    const database = await openDeviceDatabase(() => {
      executed += 1;
    });
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const rest = {
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
      loadedAt,
    };
    store.replaceWithServerCopy({ ...rest, tasks: [toDeviceTask(vitaminsId, 'Vitamins')] });
    executed = 0;

    const answers = [store.hasLoaded(), store.hasLoaded(), store.hasLoadedLabels()];

    expect(answers).toEqual([true, true, true]);
    expect(executed).toBe(1);
  });

  it('has no tasks after the server copy lost its last task', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const rest = {
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
      loadedAt,
    };
    store.replaceWithServerCopy({ ...rest, tasks: [toDeviceTask(vitaminsId, 'Vitamins')] });
    const hadTasks = store.hasTasks();

    store.replaceWithServerCopy({ ...rest, tasks: [] });

    expect(hadTasks).toBe(true);
    expect(store.hasTasks()).toBe(false);
  });

  it('follows the order of the server copy when a task moved, came, or went', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const rest = {
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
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

  it('reads every task after more rows than one page', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const count = 250;
    const tasks = Array.from({ length: count }, (_, index) =>
      toDeviceTask(`task-${String(index).padStart(4, '0')}`, `Task ${index + 1}`)
    );

    store.replaceWithServerCopy({
      tasks,
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      labels: [],
      history: [],
      loadedAt,
    });

    expect(store.readTasks().map(task => task.title)).toEqual(tasks.map(task => task.title));
  });
});
