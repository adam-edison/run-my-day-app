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
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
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
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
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

  it('asks before leaving with an empty title, and keeps editing when the user chooses to', async () => {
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
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.clear(await screen.findByDisplayValue('Pay rent'));
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByText('Leave without your unsaved changes?')).toBeOnTheScreen();
    expect(
      screen.getByText('A field has an error, so your changes are not saved.')
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByText('Leave without your unsaved changes?')).toBeNull();
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('returns to the task list without the empty title after Leave without them', async () => {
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
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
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
    await user.press(screen.getByRole('button', { name: 'Leave without them' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('asks before the sidebar leaves the editor with an empty title', async () => {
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
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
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

    expect(screen.getByText('Leave without your unsaved changes?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Leave without them' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });
});
