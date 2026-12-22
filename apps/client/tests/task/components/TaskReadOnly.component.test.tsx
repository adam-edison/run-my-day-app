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

describe('a Done or Canceled task in the task editor', () => {
  it('greys out every field but the status of an Archived task', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'archived' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Old report',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Old report',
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(await screen.findByRole('button', { name: 'Status, Archived' })).toBeEnabled();
    expect(screen.getByLabelText('Title')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Priority, No priority' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Due, / })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add step' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Archive task' })).toBeDisabled();
  });

  it('greys out every field of a Done task, and Undo of its completion makes them work again', async () => {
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
          title: 'Pay rent',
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

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByRole('button', { name: 'Status, Done' });

    expect(screen.getByLabelText('Title')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Priority, No priority' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Due, / })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Due, / })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Pay rent done' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add step' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Select steps' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Archive task' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeEnabled();
    expect(screen.getByLabelText('Title')).toBeEnabled();
    expect(screen.getByLabelText('Title')).toHaveProp('editable', true);
    expect(screen.getByRole('button', { name: 'Priority, No priority' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Add step' })).toBeEnabled();
  });

  it('greys out a Canceled task until its Status menu sets Ready, then saves a new title', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'canceled' as const,
      priority: 'high' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Call the bank',
      groups: [],
      steps: [
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Call the bank',
          estimateSeconds: 600,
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
    await screen.findByRole('button', { name: 'Status, Canceled' });

    expect(screen.getByLabelText('Title')).toBeDisabled();
    expect(screen.getByLabelText('Title')).toHaveProp('editable', false);
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Mark Call the bank done' })).toBeDisabled();
    expect(screen.getByLabelText('Step 1')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Change the length of Call the bank, 10 min' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Status, Canceled' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Status, Canceled' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toBeEnabled();

    await user.type(screen.getByLabelText('Title'), ' today');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => [request.title, request.status])).toEqual([
      ['Call the bank', 'ready'],
      ['Call the bank today', undefined],
    ]);
  });

  it('moves a Done task back to Ready from its Status menu, and its title and its step become editable again', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Shower',
      groups: [],
      steps: [
        {
          id: '9b3e7a8c-5d0f-4ec1-8b62-7d8e9fa0b1c2',
          title: 'Shower',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 290,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Mark Shower done' })).toBeEnabled();
    expect(screen.getByLabelText('Title')).toBeEnabled();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual(['ready']);
  });
});
