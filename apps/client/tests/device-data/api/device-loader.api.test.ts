import { describe, expect, it } from 'vitest';

import { DeviceLoaderClient } from '../../../src/device-data/api/device-loader.client';
import { ScreenPaintClient } from '../../../src/device-data/api/screen-paint.client';
import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openHeldServer } from '../../_fixtures/device-data/held-server';

describe('first read of the device copy', () => {
  it('gives the tasks on the device while the server has not answered, and the new title after the answer', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent'), toDeviceTask('b', 'Buy milk')],
      onServer: [toDeviceTask('a', 'Pay rent'), toDeviceTask('b', 'Buy oat milk')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());

    const { store } = await loader.whenCopied();
    const beforeAnswer = store.readTasks().map(task => task.title);
    answer.resolve();
    await loader.whenLoaded();
    const afterAnswer = store.readTasks().map(task => task.title);

    expect(beforeAnswer).toEqual(['Pay rent', 'Buy milk']);
    expect(afterAnswer).toEqual(['Pay rent', 'Buy oat milk']);
  });

  it('keeps the tasks on the device when the server does not answer', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());

    await loader.whenCopied();
    answer.reject(new Error('Server error'));
    const { store } = await loader.whenLoaded();

    expect(store.readTasks().map(task => task.title)).toEqual(['Pay rent']);
  });

  it('gives the tasks on the device when the wait ends before the server answers', async () => {
    const { deviceData, syncServer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [toDeviceTask('a', 'Pay the rent')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());
    const wait = new AbortController();

    const read = loader.whenLoaded(wait.signal);
    wait.abort();
    const { store } = await read;

    expect(store.readTasks().map(task => task.title)).toEqual(['Pay rent']);
  });

  it('waits for the server when the device has no copy yet, and fails when that first load fails', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: null,
      onServer: [],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());
    let hasSettled = false;

    const firstRead = loader.whenCopied().finally(() => {
      hasSettled = true;
    });
    firstRead.catch(() => undefined);
    await new Promise(resolve => setTimeout(resolve, 10));
    const hadSettledBeforeAnswer = hasSettled;
    answer.reject(new Error('Server error'));

    await expect(firstRead).rejects.toThrow('Server error');
    expect(hadSettledBeforeAnswer).toBe(false);
  });

  it('waits for the server when the copy on the device has no tasks', async () => {
    const { deviceData, syncServer, answer } = await openHeldServer({
      onDevice: [],
      onServer: [toDeviceTask('a', 'Pay rent')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());

    const firstRead = loader.whenCopied();
    answer.resolve();
    const { store } = await firstRead;

    expect(store.readTasks().map(task => task.title)).toEqual(['Pay rent']);
  });

  it('saves a new sort of a view while the server has not answered', async () => {
    const { deviceData, syncServer } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [],
    });
    const { store } = await deviceData.whenOpen();
    const view = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
      manualOrder: [],
      limit: null,
    };
    store.replaceWithServerCopy({
      tasks: [toDeviceTask('a', 'Pay rent')],
      routines: [],
      taskViews: [view],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' },
      loadedAt: '2026-12-17T08:00:00.000Z',
    });
    const taskViews = new DeviceTaskViewClient({
      deviceLoader: new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient()),
      ids: new IdClientFake(),
      clock: { now: () => new Date('2026-12-17T08:00:00.000Z') },
    });
    const { signal } = new AbortController();
    const sorts = [{ property: 'title' as const, direction: 'ascending' as const }];

    await taskViews.updateTaskView({ id: view.id, filter: view.filter, sorts }, signal);

    expect(store.readTaskViews().map(saved => saved.sorts)).toEqual([sorts]);
  });

  it('asks the server once for reads that start together', async () => {
    const { deviceData, syncServer, answer, refreshes } = await openHeldServer({
      onDevice: [toDeviceTask('a', 'Pay rent')],
      onServer: [toDeviceTask('a', 'Pay rent')],
    });
    const loader = new DeviceLoaderClient(deviceData, syncServer, new ScreenPaintClient());

    await loader.whenCopied();
    await loader.whenCopied();
    answer.resolve();
    await loader.whenLoaded();

    expect(refreshes).toHaveLength(1);
  });
});
