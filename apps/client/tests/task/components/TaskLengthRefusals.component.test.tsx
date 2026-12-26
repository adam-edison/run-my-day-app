import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { RoutinesTooLongTaskSaveApiFake } from '../../_fakes/task/routines-too-long-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task length refusals in the task editor', () => {
  it('says a task can be at most 24 hours and keeps 9 loops of Rest when the server refuses the save', async () => {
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
      title: 'Road trip',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Drive',
          estimateSeconds: 72_000,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
          title: 'Rest',
          estimateSeconds: 1800,
          loopCount: 8,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new FailingTaskSaveApiFake(task, 'taskTooLong');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Rest');
    await user.press(await screen.findByRole('button', { name: 'Loops, 8' }));
    await user.press(screen.getByRole('button', { name: '9' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      await screen.findByText('A task can be at most 24 hours. Shorten the task to save again.')
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Loops, 9' })).toBeOnTheScreen();
    await closeStep(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A task can be at most 24 hours. Shorten the task to save again.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(screen.getByText('2 steps, 24 h 30 min')).toBeOnTheScreen();
  });

  it('names Evening routine and Weekend routine when the save would make them longer than 24 hours', async () => {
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
      title: 'Road trip',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Drive',
          estimateSeconds: 72_000,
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
    const routineNames = ['Evening routine', 'Weekend routine'];
    const taskApi = new RoutinesTooLongTaskSaveApiFake(task, routineNames);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Road trip');

    await user.type(title, ' north');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Evening routine and Weekend routine would be longer than 24 hours. ' +
        'Shorten the task to save again.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Road trip north');
  });
});
