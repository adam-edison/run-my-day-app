import { screen, within } from '@testing-library/react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { StepTracksFake } from '../../_fakes/own-sound/step-tracks.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import {
  openSoundPage,
  firstItemId,
  soundsAddress,
  readRowNames,
  toSongTrack,
  toWorkout,
  waitForSaves,
  whistleId,
} from '../../_fixtures/own-sound/sound-pages';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the window "Add a sound"', () => {
  it('shows how to add your own sounds, and the ten built-in sounds', async () => {
    const { user } = await openSoundPage(soundsAddress, { tasks: [toWorkout()] });

    await user.press(screen.getByRole('button', { name: 'Add a sound' }));

    const window = within(await screen.findByLabelText('Add a sound'));
    expect(window.getByText('Add your sound files in Music, under Sounds.')).toBeOnTheScreen();
    expect(window.getByRole('button', { name: 'A track from your Library' })).toBeOnTheScreen();
    const builtIn = within(window.getByLabelText('Built-in sounds'));
    expect(builtIn.getAllByRole('button', { name: /^Play / })).toHaveLength(10);
  });

  it('plays a built-in sound without adding it, and adds the one that you press', async () => {
    const { player, server, user } = await openSoundPage(soundsAddress, { tasks: [toWorkout()] });
    await user.press(screen.getByRole('button', { name: 'Add a sound' }));

    await user.press(await screen.findByRole('button', { name: 'Play Magic' }));
    expect(player.triedSounds).toMatchObject([{ type: 'builtInSound', name: 'magic' }]);
    await user.press(screen.getByRole('button', { name: 'Add Wine glass' }));
    await waitForSaves();

    expect(screen.queryByLabelText('Add a sound')).toBeNull();
    expect(readRowNames('Sounds and vibrations')).toEqual(['Announcement', 'Wine glass']);
    expect(server.taskApi.tasks[0]?.steps[0]?.startSounds).toMatchObject([
      { type: 'announcement' },
      { type: 'builtInSound', name: 'wineGlass' },
    ]);
  });

  it('adds your own sound, also one that is not on this device', async () => {
    const { user } = await openSoundPage(soundsAddress, {
      names: ['Whistle', 'Boxing bell'],
      namesOnDevice: ['Whistle'],
      tasks: [toWorkout()],
    });

    await user.press(screen.getByRole('button', { name: 'Add a sound' }));
    await user.press(await screen.findByRole('button', { name: 'Add Whistle' }));
    await user.press(screen.getByRole('button', { name: 'Add a sound' }));
    await user.press(
      await screen.findByRole('button', { name: 'Add Boxing bell, not on this device' })
    );

    expect(readRowNames('Sounds and vibrations')).toEqual([
      'Announcement',
      'Whistle',
      'Boxing bell',
    ]);
  });
});

describe('the window "A track from your Library"', () => {
  it('finds a track by its title, and adds it to the step', async () => {
    const tracks = [
      toCatalogTrack('tiger.mp3', { title: 'Eye Of The Tiger' }),
      toCatalogTrack('kettle.mp3', { title: 'Slow Kettle' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const { server, user } = await openSoundPage(soundsAddress, {
      tasks: [toWorkout()],
      clients: { musicCatalog },
    });
    await user.press(screen.getByRole('button', { name: 'Add a sound' }));
    await user.press(await screen.findByRole('button', { name: 'A track from your Library' }));

    await user.type(await screen.findByLabelText('Search tracks'), 'nothing like this');
    expect(await screen.findByText('No tracks match.')).toBeOnTheScreen();
    await user.clear(screen.getByLabelText('Search tracks'));
    await user.type(screen.getByLabelText('Search tracks'), 'tiger');
    expect(screen.queryByRole('button', { name: 'Add Slow Kettle' })).toBeNull();
    await user.press(await screen.findByRole('button', { name: 'Add Eye Of The Tiger' }));
    await waitForSaves();

    expect(screen.queryByLabelText('Search tracks')).toBeNull();
    expect(readRowNames('Sounds and vibrations')).toEqual(['Announcement', 'Eye Of The Tiger']);
    expect(server.taskApi.tasks[0]?.steps[0]?.startSounds?.[1]).toMatchObject({
      type: 'track',
      track: { title: 'Eye Of The Tiger' },
    });
  });

  it('says how to add a music folder when the Library has no tracks', async () => {
    const { user } = await openSoundPage(soundsAddress, { tasks: [toWorkout()] });

    await user.press(screen.getByRole('button', { name: 'Add a sound' }));
    await user.press(await screen.findByRole('button', { name: 'A track from your Library' }));

    expect(await screen.findByText(/^No tracks yet\. In Settings/)).toBeOnTheScreen();
  });
});

describe('the play button of a step sound', () => {
  it('plays a track after you allow its folder, and shows a message after you refuse', async () => {
    const song = { id: firstItemId, type: 'track' as const, track: toSongTrack('Slow Kettle') };
    const file = toCatalogTrack('kettle.mp3');
    const stepTracks = new StepTracksFake({ 'Slow Kettle': file }, ['refused', 'allowed']);
    const { player, user } = await openSoundPage(soundsAddress, {
      tasks: [toWorkout([song])],
      clients: { stepTracks },
    });
    const play = screen.getByRole('button', { name: 'Play Slow Kettle' });

    await user.press(play);
    expect(
      await screen.findByText(
        'Run My Day needs access to your music folder. Press play again, and allow it.'
      )
    ).toBeOnTheScreen();
    expect(player.triedSounds).toEqual([]);
    const reloadsBefore = player.reloadCount;
    await user.press(play);
    await waitForSaves();

    expect(player.triedSounds).toEqual([song]);
    expect(player.reloadCount).toBe(reloadsBefore + 1);
  });

  it('plays your own sound', async () => {
    const whistle = { id: firstItemId, type: 'ownSound' as const, ownSoundId: whistleId };
    const { player, user } = await openSoundPage(soundsAddress, {
      names: ['Whistle'],
      namesOnDevice: ['Whistle'],
      tasks: [toWorkout([whistle])],
    });

    await user.press(screen.getByRole('button', { name: 'Play Whistle' }));
    await waitForSaves();

    expect(player.triedSounds).toEqual([whistle]);
  });
});
