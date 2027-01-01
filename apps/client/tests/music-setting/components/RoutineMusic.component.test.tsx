import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { toTestPlaylist, toTestTrack } from '../../_fixtures/playlist/device-playlist';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the music of a routine', () => {
  it('chooses a playlist, shows it on the routine page, and removes it again', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Green Hour')]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    const { clients, routineApi } = createRoutineClients([routine], [shower], { playlistApi });
    const user = userEvent.setup();
    const unset = { name: 'Music, What is already playing' };
    await openTasks(clients, '/routines/morning');

    await user.press(await screen.findByRole('button', unset));
    await screen.findByRole('button', { name: 'Back to the routine' });
    await user.press(await screen.findByRole('button', unset));
    expect(await screen.findByRole('button', { name: 'No music' })).toBeOnTheScreen();
    await user.press(await screen.findByRole('button', { name: 'Kitchen, 1 track' }));

    expect(await screen.findByRole('button', { name: 'Remove Kitchen' })).toBeOnTheScreen();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({
        music: { type: 'playlist', playlistId: kitchen.id },
      })
    );
    await user.press(screen.getByRole('button', { name: 'Back to the routine' }));
    await user.press(await screen.findByRole('button', { name: 'Music, Kitchen' }));
    await user.press(await screen.findByRole('button', { name: 'Remove Kitchen' }));

    expect(await screen.findByRole('button', unset)).toBeOnTheScreen();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ music: { type: 'alreadyPlaying' } })
    );
  });

  it('still shows the name of an archived playlist, and does not offer it to other routines', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const kitchen = { ...toTestPlaylist('Kitchen', []), isArchived: true };
    const music = { type: 'playlist' as const, playlistId: kitchen.id };
    const morning = { ...toRoutine('morning', 'Morning routine', [shower]), music };
    const evening = toRoutine('evening', 'Evening routine', [shower]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    const { clients } = createRoutineClients([morning, evening], [shower], { playlistApi });

    await openTasks(clients, '/routines/morning');
    expect(await screen.findByRole('button', { name: 'Music, Kitchen' })).toBeOnTheScreen();
    await testRouter.push('/routines/evening/music-choice');

    expect(await screen.findByRole('button', { name: 'No music' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kitchen, 0 tracks' })).toBeNull();
  });

  it('shows the music of an archived routine, and does not let you change it', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = {
      ...toRoutine('morning', 'Morning routine', [shower]),
      isArchived: true,
      music: { type: 'silence' as const },
    };
    const { clients } = createRoutineClients([routine], [shower]);

    await openTasks(clients, '/routines/morning');

    expect(await screen.findByLabelText('Music, No music')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Music, No music' })).toBeNull();
  });
});
