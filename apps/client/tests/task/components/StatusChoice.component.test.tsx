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
  it('offers every status but Done, and saves Backlog as the chosen status', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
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

    expect(screen.getByRole('radio', { name: 'Ready' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Inbox' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Started' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Canceled' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Done' })).toBeDisabled();

    await user.press(screen.getByRole('radio', { name: 'Backlog' }));

    expect(screen.getByRole('radio', { name: 'Backlog' })).toBeChecked();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual(['backlog']);
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['backlog']);
  });

  it('locks the status of a Done task, and keeps it Done when only its title is saved', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'done' as const,
      due: null,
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

    expect(screen.getByRole('radio', { name: 'Done' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Ready' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Canceled' })).toBeDisabled();

    await user.type(title, ' at the post office');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Done' })).toBeChecked();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual([undefined]);
    expect(taskApi.tasks.map(saved => [saved.title, saved.status])).toEqual([
      ['Buy stamps at the post office', 'done'],
    ]);
  });
});
