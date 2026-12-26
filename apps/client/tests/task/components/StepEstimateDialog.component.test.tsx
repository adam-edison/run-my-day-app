import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step length dialog', () => {
  it('fills 1, 3, and 0 from the right and saves 1 minute 30 seconds', async () => {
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
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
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
    await screen.findByText('Dishes');

    await openStep(user, 'Dishes');
    await user.press(await screen.findByRole('button', { name: 'Length, 10 min' }));

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 00m 00s');

    await user.press(screen.getByRole('button', { name: '1' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: '0' }));

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 01m 30s');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    await closeStep(user);

    expect(await screen.findByText('1 step, 1 min 30 s')).toBeOnTheScreen();

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 90,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });

  it('removes the last digit and refuses a zero length', async () => {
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
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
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
    await screen.findByText('Dishes');

    await openStep(user, 'Dishes');
    await user.press(await screen.findByRole('button', { name: 'Length, 10 min' }));
    await user.press(screen.getByRole('button', { name: '5' }));
    await user.press(screen.getByRole('button', { name: 'Delete the last digit' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 second.');
    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 00m 00s');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Length, 10 min' })).toBeOnTheScreen();
  });

  it('refuses 26 hours with a message, keeps the typed length, and saves 24 hours', async () => {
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
      title: 'Write the report',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Write the report',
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
    await openStep(user, 'Write the report');
    await user.press(await screen.findByRole('button', { name: 'Length, 5 min' }));
    for (const digit of ['2', '6', '0', '0', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('26h 00m 00s');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('A step can be at most 24 hours.');
    expect(screen.getByLabelText('Length')).toHaveDisplayValue('26h 00m 00s');
    expect(taskApi.savedRequests).toEqual([]);

    for (let count = 0; count < 6; count += 1) {
      await user.press(screen.getByRole('button', { name: 'Delete the last digit' }));
    }
    for (const digit of ['2', '4', '0', '0', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('24h 00m 00s');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Write the report',
        estimateSeconds: 86_400,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });
});
