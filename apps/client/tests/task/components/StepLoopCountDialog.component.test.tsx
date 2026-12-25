import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step loops dialog', () => {
  it('sets 3 loops on "10 push-ups", shows them, and counts the task estimate 3 times', async () => {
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
      title: 'Push-ups',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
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
    await screen.findByDisplayValue('10 push-ups');

    expect(screen.getByText('1 step · 2 min')).toBeOnTheScreen();
    expect(screen.queryByText('× 3')).not.toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of 10 push-ups, 1 loop' })
    );

    expect(screen.getByText('Step loops')).toBeOnTheScreen();
    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('');

    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.queryByText('Step loops')).not.toBeOnTheScreen();
    expect(screen.getByText('× 3')).toBeOnTheScreen();
    expect(screen.getByText('1 step · 6 min')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Change the loop count of 10 push-ups, 3 loops' })
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });

  it('refuses 0 loops, takes at most 3 digits, and keeps the loop count after Cancel', async () => {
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
      title: 'Push-ups',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 300,
          loopCount: 12,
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
    await screen.findByDisplayValue('10 push-ups');

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of 10 push-ups, 12 loops' })
    );
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 loop.');

    for (const digit of ['9', '9', '9', '9']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }

    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('999');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('× 12')).toBeOnTheScreen();
    expect(screen.getByText('1 step · 1 h')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('turns off the loop button of a done step', async () => {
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
      title: 'Core',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Plank',
          estimateSeconds: 60,
          loopCount: 3,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 180,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
          title: 'Rest',
          estimateSeconds: 30,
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
    await screen.findByDisplayValue('Rest');

    expect(
      screen.getByRole('button', { name: 'Change the loop count of Plank, 3 loops' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Change the loop count of Rest, 1 loop' })
    ).toBeEnabled();
  });

  it('keeps the typed loops after a press outside the dialog, and drops them after Cancel', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Pack gym bag');
    const loops = { name: 'Change the loop count of Pack gym bag, 1 loop' };

    await user.press(screen.getByRole('button', loops));
    await user.press(screen.getByRole('button', { name: '7' }));
    await user.press(
      getOnlyHostElement(
        node => node.props['aria-hidden'] === true && typeof node.props.onClick === 'function'
      )
    );
    expect(screen.queryByText('Step loops')).toBeNull();

    await user.press(screen.getByRole('button', loops));
    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('7');
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await user.press(screen.getByRole('button', loops));

    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('');
    expect(taskApi.savedRequests).toEqual([]);
  });
});
