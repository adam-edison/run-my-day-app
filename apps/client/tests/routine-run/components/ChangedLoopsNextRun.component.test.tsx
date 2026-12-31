import { screen, userEvent } from '@testing-library/react-native';

import {
  changeOnOtherDevice,
  noticeChangeOnOtherDevice,
  openServerRun,
  readFinishedRounds,
  readServerTask,
  readStepRuns,
  toLoopedTabata,
} from '../../_fixtures/routine-run/tabata-run';
import {
  finishSteps,
  getCurrentStep,
  openRunRows,
  passSeconds,
  startAgain,
  stopPausedRun,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a group whose rounds go on in the next run', () => {
  it('plays a step added to the group from round 2 on, and ends after round 3 when Round is raised to 3 loops', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toLoopedTabata(2)]);
    await finishSteps(user, 2);

    expect(getCurrentStep().getByLabelText('Round 2 of 2')).toBeOnTheScreen();

    await passSeconds(1);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');
    const shake = {
      id: 'c0a1b2c3-d4e5-4f60-8a7b-8c9d0e1f2a3b',
      title: 'Shake',
      progress: {
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 1,
        finishedLoops: 0,
      },
    };
    await changeOnOtherDevice(server, 'Tabata', ({ groups, steps }) => ({
      groups: groups.map(group => ({ ...group, loopCount: 3 })),
      steps: [steps[0]!, steps[1]!, { ...steps[1]!, ...shake }, steps[2]!],
    }));
    await noticeChangeOnOtherDevice(server);
    await passSeconds(1);
    await startAgain(user, 'Morning routine');

    const played = [];
    for (let step = 1; step <= 6; step += 1) {
      const current = getCurrentStep();
      const name = current.getByRole('heading').props.children;
      played.push(`${name}, ${current.getByLabelText(/^Round/).props['aria-label']}`);
      await finishSteps(user, 1);
    }

    expect(played).toEqual([
      'Work, Round 2 of 3',
      'Rest, Round 2 of 3',
      'Shake, Round 2 of 3',
      'Work, Round 3 of 3',
      'Rest, Round 3 of 3',
      'Shake, Round 3 of 3',
    ]);
    expect(getCurrentStep().getByRole('heading', { name: 'Set break' })).toBeOnTheScreen();
  });

  it('ends after round 2 when Round is lowered to 2 loops, and records each finished step once with both runs', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toLoopedTabata(8)]);
    await finishSteps(user, 3);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Rest' })).toBeOnTheScreen();
    expect(getCurrentStep().getByLabelText('Round 2 of 8')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');
    await changeOnOtherDevice(server, 'Tabata', ({ groups }) => ({
      groups: groups.map(group => ({ ...group, loopCount: 2 })),
    }));
    await noticeChangeOnOtherDevice(server);
    await passSeconds(1);
    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByLabelText('Round 2 of 2')).toBeOnTheScreen();

    await passSeconds(1);
    await finishSteps(user, 1);

    expect(getCurrentStep().getByRole('heading', { name: 'Set break' })).toBeOnTheScreen();

    await passSeconds(1);
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(readServerTask(server, 'Tabata')?.status).toBe('done');
    expect(readStepRuns(server)).toEqual([
      {
        outcome: 'incomplete',
        steps: ['Work done', 'Rest done', 'Work done', 'Rest interrupted'],
      },
      { outcome: 'complete', steps: ['Rest done', 'Set break done'] },
    ]);
  });

  it('starts at Set break and saves Work and Rest as done when the 2 rounds left to them are already finished', async () => {
    const user = userEvent.setup();
    const tabata = toLoopedTabata(2);
    const steps = tabata.steps.map(step =>
      step.title === 'Set break' ? step : { ...step, finishedRounds: 2 }
    );
    const { server } = await openServerRun([{ ...tabata, steps }]);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Set break' })).toBeOnTheScreen();
    expect(readServerTask(server, 'Tabata')?.steps.map(step => step.status)).toEqual([
      'done',
      'done',
      'ready',
    ]);

    await openRunRows(user, 'All steps');

    expect(screen.getByRole('heading', { name: 'Step 1 of 1' })).toBeOnTheScreen();
  });

  it('starts at Work of round 4 when Rest of round 3 is checked off by hand after a stop', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toLoopedTabata(8)]);
    await finishSteps(user, 5);
    await passSeconds(1);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');

    const tabata = readServerTask(server, 'Tabata')!;
    await server.taskApi.markStepDone({
      id: tabata.id,
      stepId: tabata.steps[1]!.id,
      timeSpentSeconds: 10,
    });
    await noticeChangeOnOtherDevice(server);
    await passSeconds(1);

    expect(readFinishedRounds(server, 'Tabata')).toEqual([3, 3, 0]);

    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(getCurrentStep().getByLabelText('Round 4 of 8')).toBeOnTheScreen();
  });
});
