import { act, screen } from '@testing-library/react-native';

import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createRoutineClients } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

const id = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

describe('pages of items that the device does not have yet', () => {
  it('shows a task when it arrives', async () => {
    const taskApi = new TaskApiFake([]);
    const clients = createAppClientsFake({ taskApi });
    await openTasks(clients, `/tasks/${id}`);
    expect(await screen.findByText('This task could not be found.')).toBeOnTheScreen();

    const task = { title: 'Water plants', operationId: id };
    await taskApi.createTask(task, new AbortController().signal);
    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByDisplayValue('Water plants')).toBeOnTheScreen();
    expect(screen.queryByText('This task could not be found.')).toBeNull();
  });

  it('still says that a task could not be found when new data arrives without it', async () => {
    const taskApi = new TaskApiFake([]);
    const clients = createAppClientsFake({ taskApi });
    await openTasks(clients, `/tasks/${id}`);
    await screen.findByText('This task could not be found.');

    await taskApi.createTask({ title: 'Buy milk' }, new AbortController().signal);
    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByText('This task could not be found.')).toBeOnTheScreen();
    expect(taskApi.loadSignals).toHaveLength(2);
  });

  it('shows a routine when it arrives', async () => {
    const { clients, routineApi } = createRoutineClients([], []);
    await openTasks(clients, '/routines/routine-1');
    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();

    await routineApi.createRoutine({ name: 'Evening routine' });
    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByDisplayValue('Evening routine')).toBeOnTheScreen();
    expect(screen.queryByText('This routine could not be found.')).toBeNull();
  });

  it('shows a playlist when it arrives', async () => {
    const playlistApi = new PlaylistApiFake([]);
    const clients = createAppClientsFake({ playlistApi });
    await openTasks(clients, `/playlists/${id}`);
    expect(await screen.findByText('This playlist could not be found.')).toBeOnTheScreen();

    await playlistApi.createPlaylist({ name: 'Kitchen', operationId: id });
    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByDisplayValue('Kitchen')).toBeOnTheScreen();
    expect(screen.queryByText('This playlist could not be found.')).toBeNull();
  });

  it('shows a block when it arrives', async () => {
    const blockApi = new BlockApiFake([]);
    const clients = createAppClientsFake({ blockApi });
    await openTasks(clients, `/blocks/${id}`);
    expect(await screen.findByText('This block could not be found.')).toBeOnTheScreen();

    await blockApi.createBlock({ name: 'Morning', operationId: id });
    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByDisplayValue('Morning')).toBeOnTheScreen();
    expect(screen.queryByText('This block could not be found.')).toBeNull();
  });
});
