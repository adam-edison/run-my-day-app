import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingDayAndTimeApiFake } from '../../_fakes/day-and-time/failing-day-and-time-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('day and time settings in the task editor', () => {
  it('shows the loading error when the settings fail to load, and opens the task after Try again', async () => {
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
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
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
    const dayAndTimeApi = new FailingDayAndTimeApiFake(new Error('Request failed'));
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, dayAndTimeApi }), '/tasks/a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Your task could not be loaded.');
    expect(screen.queryByLabelText('Title')).toBeNull();
    await userEvent
      .setup({ advanceTimers: jest.advanceTimersByTime })
      .press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Renew passport');
  });
});
