import { act, screen, userEvent, waitFor } from '@testing-library/react-native';

import { router } from 'expo-router';

import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { toBlock } from '../../_fixtures/block/block-pages';
import { toPlaylist } from '../../_fixtures/playlist/test-playlist';
import { pressArea } from '../../_fixtures/press-area';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

const QUESTION = 'Leave without your unsaved changes?';

describe('going to another area from a page with an empty name', () => {
  it('stays on the task when you press "Keep editing"', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup();
    await user.clear(await screen.findByDisplayValue('Workout'));

    await pressArea('Music');
    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen).toHavePathname('/tasks/a');
    expect(screen.queryByText(QUESTION)).toBeNull();
    expect(screen.queryByDisplayValue('Workout')).toBeNull();
  });

  it('shows Music after "Leave without them", and then the task with its old name', async () => {
    const { clients, taskApi } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup();
    await user.clear(await screen.findByDisplayValue('Workout'));

    await pressArea('Music');
    await user.press(screen.getByRole('button', { name: 'Leave without them' }));
    expect(screen).toHavePathname('/library');

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a');
    expect(await screen.findByDisplayValue('Workout')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('asks on a step when its task has no name', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup();
    await user.clear(await screen.findByDisplayValue('Workout'));
    await user.press(screen.getByRole('button', { name: 'Settings of Step 1' }));
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');

    await pressArea('Music');

    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');
  });

  it('keeps both pages when you leave the changes of a routine and then keep editing its task', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients([toRoutine('r', 'Morning', [shower])], [shower]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: /^Morning/ }));
    await user.clear(await screen.findByDisplayValue('Morning'));
    await act(() => router.push('/tasks/shower'));
    await user.clear(await screen.findByDisplayValue('Shower'));

    await pressArea('Music');
    const questionOfRoutine = { name: 'Leave without them', includeHiddenElements: true };
    await user.press(screen.getByRole('button', questionOfRoutine));
    await user.press(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(screen).toHavePathname('/tasks/shower');

    await pressArea('Music');
    await user.press(screen.getByRole('button', { name: 'Leave without them' }));
    expect(screen).toHavePathname('/library');

    await act(() => router.back());
    expect(screen).toHavePathname('/tasks/shower');
    expect(await screen.findByDisplayValue('Shower')).toBeOnTheScreen();
    await act(() => router.back());
    expect(screen).toHavePathname('/routines/r');
    expect(await screen.findByDisplayValue('Morning')).toBeOnTheScreen();
  });

  it('asks on the page of a routine', async () => {
    const { clients } = createRoutineClients([toRoutine('r', 'Morning', [])], []);
    await openTasks(clients, '/routines/r');
    await userEvent.setup().clear(await screen.findByDisplayValue('Morning'));

    await pressArea('Music');

    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    expect(screen).toHavePathname('/routines/r');
  });

  it('asks on the page of a block', async () => {
    const blockApi = new BlockApiFake([toBlock('Chores', { id: 'chores' })]);
    const { clients } = createRoutineClients([], [], { blockApi });
    await openTasks(clients, '/blocks/chores');
    await userEvent.setup().clear(await screen.findByDisplayValue('Chores'));

    await pressArea('Music');

    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    expect(screen).toHavePathname('/blocks/chores');
  });

  it('asks on the page of a playlist', async () => {
    const playlist = { ...toPlaylist('Focus'), id: 'focus' };
    const { clients } = createRoutineClients([], [], {
      playlistApi: new PlaylistApiFake([playlist]),
    });
    await openTasks(clients, '/playlists/focus');
    await userEvent.setup().clear(await screen.findByDisplayValue('Focus'));

    await pressArea('Plan');

    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    expect(screen).toHavePathname('/playlists/focus');
  });

  it('shows Music after you change a name and press Music at once, and saves the name', async () => {
    const task = toTask('a', 'Workout', [5]);
    const steps = task.steps.map(step => ({ ...step, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }));
    const { clients, taskApi } = createRoutineClients([], [{ ...task, steps }]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup();
    await user.type(await screen.findByDisplayValue('Workout'), ' at home');

    await pressArea('Music');
    await waitFor(() => expect(screen).toHavePathname('/library'));

    await pressArea('Plan');
    expect(await screen.findByDisplayValue('Workout at home')).toBeOnTheScreen();
    await waitFor(
      () => expect(taskApi.tasks.map(({ title }) => title)).toEqual(['Workout at home']),
      { timeout: 3000 }
    );
  });

  it('asks when you go back to Music from a task that you opened after it', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup();
    await pressArea('Music');
    await pressArea('Plan');
    await user.clear(await screen.findByDisplayValue('Workout'));

    await act(() => router.back());

    expect(screen.getByText(QUESTION)).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks/a');
  });
});
