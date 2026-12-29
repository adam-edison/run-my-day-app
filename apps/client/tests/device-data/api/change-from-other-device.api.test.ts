import { describe, expect, it, vi } from 'vitest';

import { SignedInAuthenticationClientFake } from '../../../../server/tests/_fakes/authentication/authentication-client.fake';
import {
  openDevice,
  startListeningServer,
} from '../../../../server/tests/_fixtures/device-sync/listening-server';
import { startSyncedDevice } from '../../_fixtures/device-data/synced-device';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('a change on another device', () => {
  it('reaches the database of this device within 2 seconds after the laptop renames a task', async () => {
    const authenticationClient = new SignedInAuthenticationClientFake({ id: userId });
    const origin = await startListeningServer({ authenticationClient });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const { id } = await laptop.createTask('Pay rent');
    const { store } = await startSyncedDevice(origin);
    await vi.waitFor(() => expect(store.readTasks()).toMatchObject([{ title: 'Pay rent' }]));

    await laptop.send('tasks/update', { id, title: 'Pay March rent' });

    await vi.waitFor(
      () => expect(store.readTasks()).toMatchObject([{ id, title: 'Pay March rent' }]),
      { timeout: 2000 }
    );
  }, 4000);

  it('reaches the plays of this device within 2 seconds after the laptop plays a track', async () => {
    const authenticationClient = new SignedInAuthenticationClientFake({ id: userId });
    const origin = await startListeningServer({ authenticationClient });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    await laptop.createTask('Pay rent');
    const { store } = await startSyncedDevice(origin);
    await vi.waitFor(() => expect(store.readTasks()).toHaveLength(1));
    const track = {
      title: 'Second Cup',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 206,
      fileName: 'second-cup.mp3',
    };
    const playedAt = '2026-12-28T20:00:00.000Z';

    await laptop.send('trackPlays/record', {
      id: 'c1b2c3d4-0000-4000-8000-000000000003',
      playedAt,
      track,
    });

    await vi.waitFor(
      () =>
        expect(store.readPlayedTracks()).toEqual([{ track, playCount: 1, lastPlayedAt: playedAt }]),
      { timeout: 2000 }
    );
  }, 4000);
});
