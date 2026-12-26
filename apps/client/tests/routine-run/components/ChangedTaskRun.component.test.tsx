import { screen, userEvent } from '@testing-library/react-native';

import {
  changeOnOtherDevice,
  everyDay,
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
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run whose task changes on another device', () => {
  it.each([3, 10])(
    'plays the 8 rounds of its start when Round changes to %i loops, completes Tabata once, and plays the new rounds in the next run',
    async loopCount => {
      const user = userEvent.setup();
      const tabata = toLoopedTabata(8, {
        due: { date: '2026-12-15', time: null, isOptional: false },
        repeat: everyDay,
      });
      const steps = tabata.steps.filter(step => step.title !== 'Rest');
      const { server } = await openServerRun([{ ...tabata, steps }]);
      await finishSteps(user, 1);
      await passSeconds(1);

      await changeOnOtherDevice(server, 'Tabata', ({ groups }) => ({
        groups: groups.map(group => ({ ...group, loopCount })),
      }));
      await finishSteps(user, 6);

      expect(getCurrentStep().getByLabelText('Round 8 of 8')).toBeOnTheScreen();

      await finishSteps(user, 1);
      await passSeconds(1);

      expect(readFinishedRounds(server, 'Tabata')).toEqual([8, 0]);
      expect(readServerTask(server, 'Tabata')?.due?.date).toBe('2026-12-15');

      await finishSteps(user, 1);
      await passSeconds(1);

      expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
      expect(screen.queryByText(/was not saved/)).not.toBeOnTheScreen();
      expect(readFinishedRounds(server, 'Tabata')).toEqual([0, 0]);
      expect(readServerTask(server, 'Tabata')).toMatchObject({
        due: { date: '2026-12-16' },
        completionCount: 1,
      });

      await startAgain(user, 'Morning routine');

      expect(getCurrentStep().getByLabelText(`Round 1 of ${loopCount}`)).toBeOnTheScreen();

      await openRunRows(user, 'Next Work');

      expect(screen.getByRole('heading', { name: `Step 1 of ${loopCount + 1}` })).toBeOnTheScreen();
    }
  );

  it('completes Workout after the 4 loops of its start when Push-ups changes to 2 loops, and keeps the 2 loops', async () => {
    const user = userEvent.setup();
    const pushUps = { title: 'Push-ups', estimateSeconds: 60, loopCount: 4 };
    const { server } = await openServerRun([toRunTask('Workout', [pushUps])]);
    await finishSteps(user, 1);
    await passSeconds(1);

    await changeOnOtherDevice(server, 'Workout', ({ steps }) => ({
      steps: steps.map(step => ({ ...step, loopCount: 2 })),
    }));
    await finishSteps(user, 2);
    await passSeconds(1);

    expect(readServerTask(server, 'Workout')).toMatchObject({
      status: 'ready',
      steps: [{ loopCount: 2, finishedLoops: 3 }],
    });

    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(readServerTask(server, 'Workout')).toMatchObject({
      status: 'done',
      completionCount: 1,
      steps: [{ status: 'done', loopCount: 2 }],
    });
  });

  it('completes Tabata without the step Stretch that is added during the run, and plays Stretch last in the next run', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([
      toLoopedTabata(2, {
        due: { date: '2026-12-15', time: null, isOptional: false },
        repeat: everyDay,
      }),
    ]);
    await finishSteps(user, 1);
    await passSeconds(1);

    await changeOnOtherDevice(server, 'Tabata', ({ steps }) => ({
      steps: [
        ...steps,
        { ...steps[2]!, id: 'c0a1b2c3-d4e5-4f60-8a7b-8c9d0e1f2a3b', title: 'Stretch' },
      ],
    }));
    await finishSteps(user, 4);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(readServerTask(server, 'Tabata')?.due?.date).toBe('2026-12-16');

    await startAgain(user, 'Morning routine');
    await finishSteps(user, 5);

    expect(getCurrentStep().getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();

    await openRunRows(user, 'All steps');

    expect(screen.getByRole('heading', { name: 'Step 6 of 6' })).toBeOnTheScreen();
  });

  it('plays on after Tabata is completed by hand, records its other rounds only as steps of the run, and plays all 3 rounds in the next run', async () => {
    const user = userEvent.setup();
    const tabata = toLoopedTabata(3, {
      due: { date: '2026-12-15', time: null, isOptional: false },
      repeat: everyDay,
    });
    const { server } = await openServerRun([tabata]);
    await finishSteps(user, 2);
    await passSeconds(1);

    await server.taskApi.completeTask({ id: tabata.id });
    await finishSteps(user, 5);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByText(/was not saved/)).not.toBeOnTheScreen();
    expect(readStepRuns(server)).toEqual([
      {
        outcome: 'complete',
        steps: [
          'Work done',
          'Rest done',
          'Work done',
          'Rest done',
          'Work done',
          'Rest done',
          'Set break done',
        ],
      },
    ]);
    expect(readFinishedRounds(server, 'Tabata')).toEqual([0, 0, 0]);
    expect(readServerTask(server, 'Tabata')).toMatchObject({
      due: { date: '2026-12-16' },
      completionCount: 1,
    });

    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByLabelText('Round 1 of 3')).toBeOnTheScreen();

    await openRunRows(user, 'Next Rest');

    expect(screen.getByRole('heading', { name: 'Step 1 of 7' })).toBeOnTheScreen();
  });

  it('keeps its 3 rounds and each finished step once when a save fails and Round changes to 5 loops, and names a step that finishes after the task is archived', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toLoopedTabata(3)]);
    server.fail('markStepDone');
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Rest' })).toBeOnTheScreen();
    expect(readFinishedRounds(server, 'Tabata')).toEqual([0, 0, 0]);

    server.accept('markStepDone');
    await passSeconds(5);

    expect(readFinishedRounds(server, 'Tabata')).toEqual([1, 0, 0]);

    await changeOnOtherDevice(server, 'Tabata', ({ groups }) => ({
      groups: groups.map(group => ({ ...group, loopCount: 5 })),
    }));
    await finishSteps(user, 1);

    await passSeconds(1);

    expect(getCurrentStep().getByLabelText('Round 2 of 3')).toBeOnTheScreen();
    expect(screen.queryByText(/was not saved/)).not.toBeOnTheScreen();

    await changeOnOtherDevice(server, 'Tabata', () => ({ status: 'archived' }));
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(getCurrentStep().getByRole('heading', { name: 'Rest' })).toBeOnTheScreen();
    expect(screen.getByText(/^“Work” was not saved/)).toBeOnTheScreen();
  });
});
