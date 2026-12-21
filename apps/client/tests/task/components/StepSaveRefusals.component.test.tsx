import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { RefusingStepDoneApiFake } from '../../_fakes/task/refusing-step-done-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step save refusals in the task editor', () => {
  it('says a step appears twice when the server refuses a repeated step, and keeps the title', async () => {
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
    const taskApi = new FailingTaskSaveApiFake(task, 'repeatedStep');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected these steps because one appears twice. Your changes are not saved.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('says a step can be at most 24 hours when the server refuses a step length', async () => {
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
    const taskApi = new FailingTaskSaveApiFake(task, 'stepTooLong');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A step can be at most 24 hours. Shorten the step to save again.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
  });

  it('asks for a shorter time when the server refuses the time spent on a step', async () => {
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
      title: 'Buy stamps',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const taskApi = new RefusingStepDoneApiFake(task, 'timeSpentTooLong');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Buy stamps done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected this time spent. Enter a shorter time.'
    );
    expect(screen.getByRole('checkbox', { name: 'Mark Buy stamps done' })).not.toBeChecked();
  });
});
