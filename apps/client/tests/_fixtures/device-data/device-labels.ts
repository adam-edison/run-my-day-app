import type { Label } from '@run-my-day/core/label';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { vi } from 'vitest';

import { DeviceLabelClient } from '../../../src/device-data/api/device-label.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceLabels({
  labels = [],
  tasks = [],
  taskViews = [],
}: {
  labels?: Label[];
  tasks?: Task[];
  taskViews?: TaskView[];
} = {}) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-28T08:00:00.000Z';
  const music = { playlists: [], playedTracks: [] };
  const defaultSound = { sound: 'correct' } as const;
  const announcementSettings = { announcesFreeTime: true };
  const settings = { announcementSettings, defaultSound };
  const others = { ...music, routines: [], blocks: [], history: [], ...settings, loadedAt };
  store.replaceWithServerCopy({
    ...others,
    tasks,
    taskViews,
    labels,
    ownSounds: [],
    lastTaskRuns: [],
  });
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const clock = { now: () => new Date('2026-12-28T08:00:00.000Z') };
  const client = new DeviceLabelClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { client, store, outbox, queueChange };
}
