import { screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { readBlockRows, toBlock } from '../../_fixtures/block/block-pages';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { getMusicBar } from '../../_fixtures/music-player/open-music';
import { openBlockApp, openBlockDay } from '../../_fixtures/routine-run/block-run';
import { runOnLaptop, toMorningRun } from '../../_fixtures/routine-run/laptop-run';
import {
  morningId,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';

const greenHour = toCatalogTrack('green-hour.mp3', {
  title: 'Green Hour',
  artist: 'Lumen Trio',
  album: 'Daylight',
  lengthInSeconds: 180,
});

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T22:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a "Sleep" event from 23:00', () => {
  it('shows no warning and no run when it starts', async () => {
    const events = [timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00')];
    await openBlockDay('/tasks', { tasks: [], blocks: [], events });

    await passSeconds(60);

    expect(screen.queryByText(/There is no block for/)).toBeNull();
    expect(screen.queryByRole('link', { name: /^Open the run of / })).toBeNull();
  });

  it('pauses the routine that runs', async () => {
    const tasks = [toRunnableTask(1, 'Make bed')];
    const events = [timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00')];
    const routines = [toMorningRoutine(tasks)];
    await openBlockDay(`/routines/${morningId}/run`, { tasks, routines, blocks: [], events });
    const pauseBefore = screen.queryByRole('button', { name: 'Pause' });

    await passSeconds(60);

    expect(pauseBefore).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
  });

  it('pauses the music with no routine running, and plays it when you press play', async () => {
    const user = userEvent.setup();
    const musicSound = new MusicSoundFake();
    const music = { musicSound, musicCatalog: new MusicCatalogFake([], [], [greenHour]) };
    const events = [timed('Sleep', '2026-12-28T23:00', '2026-12-28T23:10')];
    await openBlockDay('/library', { tasks: [], blocks: [], events }, music);
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    await passSeconds(60);
    const commandsInSleep = [...musicSound.commands];
    await passSeconds(660);
    const commandsAfterSleep = [...musicSound.commands];
    await user.press(getMusicBar().getByRole('button', { name: 'Play the music' }));

    expect(commandsInSleep).toEqual(['pause']);
    expect(commandsAfterSleep).toEqual(['pause']);
    expect(musicSound.commands).toEqual(['pause', 'resume']);
  });

  it('keeps the music paused when you resume the routine', async () => {
    const user = userEvent.setup();
    const musicSound = new MusicSoundFake();
    const music = { musicSound, musicCatalog: new MusicCatalogFake([], [], [greenHour]) };
    const tasks = [toRunnableTask(1, 'Make bed')];
    const events = [timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00')];
    const items = { tasks, routines: [toMorningRoutine(tasks)], blocks: [], events };
    await openBlockDay('/library', items, music);
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await testRouter.push(`/routines/${morningId}/run`);
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(musicSound.commands).toEqual(['pause']);
    expect(getMusicBar().getByRole('button', { name: 'Play the music' })).toBeOnTheScreen();
  });

  it('leaves the routine on the laptop running, and shows no bar for itself', async () => {
    const tasks = [toRunnableTask(1, 'Make bed')];
    const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
    runOnLaptop(server, [toMorningRun(tasks, 60)]);
    const calendar = new CalendarApiFake();
    calendar.events = [timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00')];
    await openBlockApp('/tasks', { server, calendar, database: await openDeviceDatabase() });

    await passSeconds(60);

    const bars = screen.getAllByLabelText(/on another device$/);
    expect(bars).toHaveLength(1);
    expect(bars[0]).toHaveAccessibleName('Morning routine on another device');
    expect(within(bars[0]!).queryByText(/paused/i)).toBeNull();
  });

  it('is not in the list of blocks', async () => {
    const events = [timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00')];
    await openBlockDay('/blocks', { tasks: [], blocks: [toBlock('Morning')], events });

    await passSeconds(60);

    expect(readBlockRows()).toEqual(['Morning']);
  });

  it('names an event that overlaps with it, until you close the message', async () => {
    const user = userEvent.setup();
    const events = [
      timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00'),
      timed('Morning', '2026-12-29T06:30', '2026-12-29T07:30'),
    ];
    await openBlockDay('/tasks', { tasks: [], blocks: [], events });
    const message = screen.queryByText("The 'Morning' calendar event overlaps with Sleep.");

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(message).not.toBeNull();
    expect(screen.queryByText(/overlaps with Sleep/)).toBeNull();
  });

  it('takes the message about an overlap away when it starts, and pauses the run', async () => {
    const tasks = [toRunnableTask(1, 'Make bed')];
    const events = [
      timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00'),
      timed('Walk', '2026-12-28T23:01', '2026-12-29T07:30'),
    ];
    const items = { tasks, routines: [toMorningRoutine(tasks)], blocks: [], events };
    await openBlockDay(`/routines/${morningId}/run`, items);
    const messageBefore = screen.queryByText(/overlaps with Sleep/);

    await passSeconds(60);

    expect(messageBefore).not.toBeNull();
    expect(screen.queryByText(/overlaps with Sleep/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();

    await passSeconds(60);

    expect(screen.queryByText(/overlaps with Sleep/)).toBeNull();
  });

  it('cuts the long title of an event that overlaps with it', async () => {
    const title = 'Breakfast with the whole family and friends';
    const events = [
      timed('Sleep', '2026-12-28T23:00', '2026-12-29T07:00'),
      timed(title, '2026-12-29T06:30', '2026-12-29T07:30'),
    ];

    await openBlockDay('/tasks', { tasks: [], blocks: [], events });

    expect(
      screen.getByText("The 'Breakfast with the whole famil…' calendar event overlaps with Sleep.")
    ).toBeOnTheScreen();
  });
});
