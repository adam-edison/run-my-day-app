import type { Block } from '@run-my-day/core/block';
import type { TaskView } from '@run-my-day/core/task-view';
import { vi } from 'vitest';

import { DeviceBlockClient } from '../../../src/device-data/api/device-block.client';
import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceBlocks(blocks: Block[] = [], taskViews: TaskView[] = []) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-27T08:00:00.000Z';
  const otherLists = {
    tasks: [],
    routines: [],
    playlists: [],
    playedTracks: [],
    labels: [],
    ownSounds: [],
    lastTaskRuns: [],
    history: [],
    announcementSettings: { announcesFreeTime: true },
    defaultSound: { sound: 'correct' } as const,
    loadedAt,
  };
  const serverCopy = { ...otherLists, taskViews, blocks };
  store.replaceWithServerCopy(serverCopy);
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const clock = { now: () => new Date('2026-12-27T08:00:00.000Z') };
  const input = { deviceLoader, ids: new IdClientFake(), clock };
  const client = new DeviceBlockClient(input);
  const taskViewClient = new DeviceTaskViewClient(input);
  return { client, taskViewClient, database, store, outbox, queueChange, serverCopy };
}
