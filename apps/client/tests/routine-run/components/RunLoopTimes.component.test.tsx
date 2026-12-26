import { screen, userEvent } from '@testing-library/react-native';

import {
  getCurrentStep,
  openTimedRun,
  passSeconds,
  startAgain,
  stopPausedRun,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

afterEach(() => {
  jest.useRealTimers();
});

describe('loops while time passes', () => {
  it('waits for Done in each loop of a step that waits, and lets the loops of the next step run out', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
    const user = userEvent.setup();
    const workout = toRunTask('Workout', [
      { title: 'Push-ups', estimateSeconds: 60, loopCount: 2, waitForDone: true },
      { title: 'Plank', estimateSeconds: 60, loopCount: 2 },
    ]);
    const { taskApi } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [workout])],
      [workout]
    );

    expect(getCurrentStep().getByText('Loop 1 of 2')).toBeOnTheScreen();
    expect(screen.getByText('ends 07:04')).toBeOnTheScreen();

    await passSeconds(90);

    expect(getCurrentStep().getByText('Loop 1 of 2')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Push-ups' })).toBeOnTheScreen();
    expect(getCurrentStep().getByText('Loop 2 of 2')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Plank' })).toBeOnTheScreen();
    expect(getCurrentStep().getByText('Loop 1 of 2')).toBeOnTheScreen();

    await passSeconds(60);

    expect(getCurrentStep().getByText('Loop 2 of 2')).toBeOnTheScreen();

    await passSeconds(60);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('done');
  });

  it('keeps the loop through a pause, and starts the stopped loop over in the next run', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
    const user = userEvent.setup();
    const pushUps = { title: 'Push-ups', estimateSeconds: 60, loopCount: 3, groupId: 'round' };
    const workout = {
      ...toRunTask('Workout', [pushUps]),
      groups: [{ id: 'round', name: 'Round', loopCount: 2, position: 0 }],
    };
    const { taskApi } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [workout])],
      [workout]
    );
    expect(getCurrentStep().getByText('1 of 2, Loop 1 of 3')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await passSeconds(20);

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await passSeconds(30);

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('0:40');

    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(getCurrentStep().getByText('1 of 2, Loop 2 of 3')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');

    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({
      status: 'ready',
      finishedRounds: 0,
      finishedLoops: 1,
    });

    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByText('1 of 2, Loop 2 of 3')).toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('1:00');

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByText('2 of 2, Loop 1 of 3')).toBeOnTheScreen();
  });
});
