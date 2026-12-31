import { screen, waitFor } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { CurrentTasksRoutineApiFake } from '../../_fakes/routine/current-tasks-routine-api.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';
import { toTestPlaylist, toTestTrack } from '../../_fixtures/playlist/device-playlist';
import { toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

describe('the music of a routine during its run', () => {
  it('plays the first track of its playlist after the app said the name of the routine', async () => {
    const makeBed = toRunTask('Make bed');
    const taskApi = new TaskApiFake([makeBed]);
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Second Cup')]);
    const music = { type: 'playlist' as const, playlistId: kitchen.id };
    const morning = { ...toRoutine('morning', 'Morning routine', [makeBed]), music };

    const { musicSound } = await openMusic('/routines/morning/run', {
      titles: ['Green Hour', 'Second Cup'],
      taskApi,
      routineApi: new CurrentTasksRoutineApiFake([morning], taskApi),
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    await screen.findByLabelText('Current step');
    const startedAtFirst = [...musicSound.started];

    await waitFor(() =>
      expect(musicSound.started).toEqual([
        { file: { folderId: 'music', path: 'second-cup.mp3' }, seconds: 0, volume: 0.6 },
      ])
    );
    expect(startedAtFirst).toEqual([]);
    expect(getMusicBar().getByText('Second Cup')).toBeOnTheScreen();
  });

  it('is lowered while the app says the name of the step, and raised after that', async () => {
    const makeBed = toRunTask('Make bed');
    const taskApi = new TaskApiFake([makeBed]);
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Second Cup')]);
    const music = { type: 'playlist' as const, playlistId: kitchen.id };
    const morning = { ...toRoutine('morning', 'Morning routine', [makeBed]), music };

    const { musicSound } = await openMusic('/routines/morning/run', {
      titles: ['Second Cup'],
      taskApi,
      routineApi: new CurrentTasksRoutineApiFake([morning], taskApi),
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['second-cup.mp3']));
    await waitFor(() => expect(musicSound.isLowered).toBe(true), { timeout: 2000 });
    await waitFor(() => expect(musicSound.isLowered).toBe(false), { timeout: 2000 });

    expect(musicSound.commands).toEqual([]);
  });

  it('starts the track of the next step only after the app said the name of the step', async () => {
    const track = { type: 'track' as const, track: toTestTrack('Green Hour') };
    const getReady = toRunTask('Get ready', [
      { title: 'Brush teeth', estimateSeconds: 300 },
      { title: 'Shower', estimateSeconds: 300, music: track },
    ]);
    const taskApi = new TaskApiFake([getReady]);
    const morning = toRoutine('morning', 'Morning routine', [getReady]);
    const { user, musicSound } = await openMusic('/routines/morning/run', {
      titles: ['Green Hour'],
      taskApi,
      routineApi: new CurrentTasksRoutineApiFake([morning], taskApi),
    });
    await screen.findByLabelText('Current step');
    await waitFor(() => expect(musicSound.isLowered).toBe(false), { timeout: 2000 });

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(musicSound.isLowered).toBe(true));
    const startedWhileSpeaking = [...musicSound.startedPaths];
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['green-hour.mp3']), {
      timeout: 3000,
    });

    expect(startedWhileSpeaking).toEqual([]);
    expect(musicSound.isLowered).toBe(false);
  });

  it('plays nothing from the library during the run, and says why', async () => {
    const makeBed = toRunTask('Make bed');
    const taskApi = new TaskApiFake([makeBed]);
    const morning = toRoutine('morning', 'Morning routine', [makeBed]);
    const { user, musicSound } = await openMusic('/routines/morning/run', {
      titles: ['Green Hour'],
      taskApi,
      routineApi: new CurrentTasksRoutineApiFake([morning], taskApi),
    });
    await screen.findByLabelText('Current step');

    await testRouter.push('/library');
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    const message = "You can't play music from the library while a routine is running.";
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(musicSound.started).toEqual([]);
  });
});
