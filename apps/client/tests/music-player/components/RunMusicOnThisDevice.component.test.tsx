import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClient } from '../../../src/clock/api/clock.client';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { MusicStoreFake } from '../../_fakes/music-player/music-store.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { getMusicBar } from '../../_fixtures/music-player/open-music';
import { toTestTrack } from '../../_fixtures/playlist/device-playlist';
import { runOnLaptop, toMorningRun } from '../../_fixtures/routine-run/laptop-run';
import {
  morningId,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the music of a run on this device', () => {
  it('starts when you move the run here from the laptop', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({ tasks: [shower] });
    const run = toMorningRun([shower], 120);
    const music = { type: 'track' as const, track: toTestTrack('Green Hour') };
    runOnLaptop(server, [{ ...run, steps: run.steps.map(step => ({ ...step, music })) }]);
    const musicSound = new MusicSoundFake();
    const { title, artist, album, lengthInSeconds } = music.track;
    const track = toCatalogTrack('green-hour.mp3', { title, artist, album, lengthInSeconds });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server, new ClockClient());
    const musicCatalog = new MusicCatalogFake([], [], [track]);
    await openSignedInScreens({ ...clients, musicCatalog, musicSound }, '/routines');

    await user.press(await screen.findByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');
    await passSeconds(5);

    expect(musicSound.started).toMatchObject([{ file: { path: 'green-hour.mp3' }, seconds: 0 }]);
  });

  it('shows in the music bar again after the session expired and you signed in', async () => {
    const music = { type: 'track' as const, track: toTestTrack('Green Hour') };
    const task = toRunnableTask(1, 'Shower');
    const shower = { ...task, steps: task.steps.map(step => ({ ...step, music })) };
    const routines = [toMorningRoutine([shower])];
    const server = new DeviceServerFake({ tasks: [shower], routines });
    const { title, artist, album, lengthInSeconds } = music.track;
    const track = toCatalogTrack('green-hour.mp3', { title, artist, album, lengthInSeconds });
    const musicCatalog = new MusicCatalogFake([], [], [track]);
    const musicStore = new MusicStoreFake();
    const database = await openDeviceDatabase();
    const address = `/routines/${morningId}/run`;
    const before = createDeviceAppClients(database, server, new ClockClient());
    await openSignedInScreens({ ...before, musicCatalog, musicStore }, address);
    await screen.findByLabelText('Music bar');
    await passSeconds(5);
    await screen.unmount();
    const clients = createDeviceAppClients(database, server, new ClockClient());
    await openSignedInScreens({ ...clients, musicCatalog, musicStore }, address);
    await screen.findByLabelText('Music bar');

    await act(async () => server.session.publish('signed-out'));
    await screen.findByRole('heading', { name: 'Sign in' });
    await act(async () => server.signIn());
    await screen.findByLabelText('Music bar');

    expect(getMusicBar().getByText('Green Hour')).toBeOnTheScreen();
  });
});
