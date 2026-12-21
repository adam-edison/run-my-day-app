import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task editor screen', () => {
  it('saves the edited title once typing stops, and shows it in the list after going back', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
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
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    const ids = new IdClientFake(['3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e']);
    await openTasks(createAppClientsFake({ taskApi, ids }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));

    const title = await screen.findByDisplayValue('Pay rent');
    await user.clear(title);
    await user.type(title, '  Pay December rent  ');

    expect(screen.getByText('Saving…')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([
      {
        id: 'a',
        title: 'Pay December rent',
        priority: 'none',
        notes: '',
        groups: [],
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Transfer money',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
          },
        ],
        due: null,
        repeat: null,
        editEventId: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      },
    ]);

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay December rent' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();
    expect(taskApi.listSignals).toHaveLength(2);
  });

  it('shows a title error, keeps a blank title on screen, and does not save it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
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
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Pay rent');
    await user.clear(title);
    await user.type(title, '   ');
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a title.');
    expect(screen.getByText('Not saved. Fix the errors below to save.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('   ');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('keeps the typed title after the server refuses a save', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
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
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new FailingTaskSaveApiFake(task, 'invalidTitle');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This title cannot be saved. Edit it to save again.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('keeps the typed title and says the app keeps trying after an unconfirmed save', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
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
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new FailingTaskSaveApiFake(task, new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      await screen.findByText('Not saved yet. The app keeps trying to reach the server.')
    ).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });
});
