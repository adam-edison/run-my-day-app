import { describe, expect, it, vi } from 'vitest';

import { SignedInAuthenticationClientFake } from '../../../../server/tests/_fakes/authentication/authentication-client.fake';
import {
  openDevice,
  startListeningServer,
} from '../../../../server/tests/_fixtures/device-sync/listening-server';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openDeviceRoutine } from '../../_fixtures/device-data/device-routine';
import { startSyncedDevice } from '../../_fixtures/device-data/synced-device';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const morningId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';
const silence = { type: 'silence' as const };
const greenHour = {
  type: 'track' as const,
  track: {
    title: 'Green Hour',
    artist: 'Lumen Trio',
    album: 'Daylight',
    lengthInSeconds: 192,
    fileName: 'green-hour.mp3',
  },
};
const { signal } = new AbortController();

describe('music settings on the device', () => {
  it('keeps the music of a routine on the device after a rename that names no music', async () => {
    const stretch = toDeviceTask('stretch', 'Stretch');
    const { routineApi } = await openDeviceRoutine(morningId, stretch, '2026-12-15T15:00:00.000Z');

    await routineApi.saveRoutine({ id: morningId, music: silence }, signal);
    await routineApi.saveRoutine({ id: morningId, name: 'Weekday routine' }, signal);
    const read = await routineApi.getRoutine({ id: morningId }, signal);

    expect(read).toMatchObject({
      type: 'loaded',
      routine: { name: 'Weekday routine', music: silence },
    });
  });

  it('gets the track that another device chose for a step', async () => {
    const authenticationClient = new SignedInAuthenticationClientFake({ id: userId });
    const origin = await startListeningServer({ authenticationClient });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const { id } = await laptop.createTask('Pay rent');
    const { store } = await startSyncedDevice(origin);
    await vi.waitFor(() => expect(store.readTasks()).toMatchObject([{ title: 'Pay rent' }]));
    const stepId = store.readTasks()[0]?.steps[0]?.id;
    const nothing = { added: [], changed: [], deletedIds: [] };

    await laptop.send('tasks/update', {
      id,
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: stepId, music: greenHour }] },
      },
    });

    await vi.waitFor(
      () =>
        expect(store.readTasks()).toMatchObject([
          { id, steps: [{ id: stepId, music: greenHour }] },
        ]),
      { timeout: 2000 }
    );
  }, 4000);
});
