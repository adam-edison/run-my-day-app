import { act, fireEvent, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openEditorMenu } from '../../_fixtures/form/editor-menu';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a Done or Canceled task in the task editor', () => {
  it('shows an Archived task as text, with only its status open to change', async () => {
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
    expect(screen.getByText('Archived, read-only')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toHaveTextContent('Old report');
    expect(screen.queryByRole('button', { name: /^Priority, / })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Due, / })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add a step' })).toBeNull();
  });

  it('shows a Done task as text, and Undo of its completion makes it editable again', async () => {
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

    expect(screen.getByText('Done, read-only')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toHaveTextContent('Pay rent');
    expect(screen.queryByRole('button', { name: /^Priority, / })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Due, / })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Pay rent done' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Add a step' })).toBeNull();
    await openEditorMenu(user);
    expect(screen.queryByRole('menuitem', { name: 'Select steps' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Insert between steps' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Archive task' })).toBeEnabled();
    await fireEvent(screen.getByRole('menuitem', { name: 'Archive task' }), 'requestClose');

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeEnabled();
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('Pay rent');
    expect(screen.getByRole('button', { name: 'Priority, No priority' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Add a step' })).toBeEnabled();
  });

  it('shows a Canceled task as text until its Status menu sets Ready, then saves a new title', async () => {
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

    expect(screen.getByLabelText('Title')).toHaveTextContent('Call the bank');
    expect(screen.getByLabelText('Priority, P2 - High')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Priority, P2 - High' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Mark Call the bank done' })).toBeDisabled();
    expect(screen.getByLabelText('Step 1')).toHaveTextContent('Call the bank');
    expect(screen.queryByRole('button', { name: /^Change the length/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Canceled' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Status, Canceled' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('Call the bank');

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
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('Shower');
    expect(taskApi.savedRequests.map(request => request.status)).toEqual(['ready']);
  });
});
