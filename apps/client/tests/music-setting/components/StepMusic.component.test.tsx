import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openMusic } from '../../_fixtures/music-player/open-music';
import { toTestPlaylist } from '../../_fixtures/playlist/device-playlist';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const stepAddress = '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

describe('the music of a step', () => {
  it('finds a track by its name, and saves it as the music of the step', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const playlistApi = new PlaylistApiFake([toTestPlaylist('Kitchen', [])]);
    const titles = ['Green Hour', 'Second Cup'];
    const { user } = await openMusic(stepAddress, { titles, taskApi, playlistApi });

    await user.press(await screen.findByRole('button', { name: 'Music, What is already playing' }));
    expect(await screen.findByRole('button', { name: 'Kitchen, 0 tracks' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Search playlists and tracks'), 'green');
    expect(screen.queryByRole('button', { name: 'Second Cup, Lumen Trio, 3:00' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'No music' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Green Hour, Lumen Trio, 3:00' }));

    expect(await screen.findByRole('button', { name: 'Music, Green Hour' })).toBeOnTheScreen();
    await waitFor(() =>
      expect(taskApi.tasks[0]?.steps[0]).toMatchObject({
        music: { type: 'track', track: { title: 'Green Hour', fileName: 'green-hour.mp3' } },
      })
    );
  });

  it('says that no music matches the search', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi }), `${stepAddress}/music`);

    await user.type(await screen.findByLabelText('Search playlists and tracks'), 'opera');

    expect(await screen.findByText('No music matches.')).toBeOnTheScreen();
  });

  it('says so when the step is no longer in the task', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/steps/deleted-step/music');

    expect(await screen.findByText('This step is no longer in the task.')).toBeOnTheScreen();
  });

  it('shows the music of a Done step, and does not let you change it', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);

    await openTasks(createAppClientsFake({ taskApi }), stepAddress);

    expect(await screen.findByLabelText('Music, What is already playing')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Music, What is already playing' })).toBeNull();
  });
});
