import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task status choice', () => {
  it('opens a menu of every status, and saves Backlog as the chosen status', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      title: 'Paint the bedroom',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Paint the bedroom',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));

    expect(screen.getByRole('menuitem', { name: 'Inbox' })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: 'Started' })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: 'Canceled' })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: 'Done' })).toBeEnabled();

    await user.press(screen.getByRole('menuitem', { name: 'Backlog' }));

    expect(screen.queryByRole('menuitem', { name: 'Backlog' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Backlog' })).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual(['backlog']);
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['backlog']);
  });

  it('keeps a Done task Done when only its title is saved', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'done' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      title: 'Buy stamps',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'done' as const,
          timeSpentSeconds: 2100,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByLabelText('Title');

    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeDisabled();

    await user.type(title, ' at the post office');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual([undefined]);
    expect(taskApi.tasks.map(saved => [saved.title, saved.status])).toEqual([
      ['Buy stamps at the post office', 'done'],
    ]);
  });
});
