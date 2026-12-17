import { userEvent } from '@testing-library/react-native';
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

describe('leaving the task editor', () => {
  it('returns to the task list at once when nothing changed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await screen.findByDisplayValue('Pay rent');

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('saves a change still waiting for typing to stop, then returns to the task list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.type(await screen.findByDisplayValue('Pay rent'), ' Friday');
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay rent Friday' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.title)).toEqual(['Pay rent Friday']);
  });

  it('returns to the task list at once without the empty title when Back is pressed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.clear(await screen.findByDisplayValue('Pay rent'));
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('returns to the task list at once without the empty title when the sidebar leaves the editor', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.clear(await screen.findByDisplayValue('Pay rent'));
    await user.press(screen.getByRole('tab', { name: 'Plan' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });
});
