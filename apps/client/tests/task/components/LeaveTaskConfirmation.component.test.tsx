import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('leaving the task editor', () => {
  it('returns to the task list at once when nothing changed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await screen.findByDisplayValue('Pay rent');

    expect(screen.queryByText('Unsaved changes')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen.queryByText('Save your changes?')).toBeNull();
  });

  it('shows unsaved changes and keeps editing when the user chooses Keep editing', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');

    expect(screen.getByText('Unsaved changes')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(screen.getByText('Save your changes?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByText('Save your changes?')).toBeNull();
    expect(screen.getByDisplayValue('Pay rent Friday')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('returns to the task list without saving after Discard changes', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.type(await screen.findByDisplayValue('Pay rent'), ' Friday');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.press(screen.getByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('saves the changes and returns to the task list after Save changes', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.type(await screen.findByDisplayValue('Pay rent'), ' Friday');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.press(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('link', { name: 'Pay rent Friday' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.title)).toEqual(['Pay rent Friday']);
  });
});
