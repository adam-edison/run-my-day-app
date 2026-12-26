import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import {
  openServerRun,
  readFinishedRounds,
  readStepRuns,
  toLoopedTabata,
} from '../../_fixtures/routine-run/tabata-run';
import {
  finishSteps,
  getCurrentStep,
  getTimeLeft,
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

describe('a run without a connection', () => {
  it('saves each step that is finished without a connection once', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toLoopedTabata(3)]);
    await passSeconds(1);
    await act(async () => server.connectionEvents.change(false));
    for (let step = 1; step <= 3; step += 1) {
      await passSeconds(1);
      await finishSteps(user, 1);
    }

    expect(readFinishedRounds(server, 'Tabata')).toEqual([0, 0, 0]);

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(5);

    expect(readFinishedRounds(server, 'Tabata')).toEqual([2, 1, 0]);

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');
    await passSeconds(1);

    expect(readStepRuns(server)).toEqual([
      {
        outcome: 'incomplete',
        steps: ['Work done', 'Rest done', 'Work done', 'Rest interrupted'],
      },
    ]);
  });

  it('records a run once when it stops offline, and starts the next run at Get dressed with its full time', async () => {
    const user = userEvent.setup();
    const tasks = [
      toRunnableTask(1, 'Make bed'),
      toRunnableTask(2, 'Shower'),
      toRunnableTask(3, 'Get dressed'),
      toRunnableTask(4, 'Stretch'),
    ];
    const server = new DeviceServerFake({ tasks, routines: [toMorningRoutine(tasks)] });
    await openSignedInRun(await openDeviceDatabase(), server);
    await passSeconds(20);
    await finishSteps(user, 1);
    await passSeconds(20);
    await act(async () => server.connectionEvents.change(false));
    await finishSteps(user, 1);
    await passSeconds(30);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Morning routine');

    expect(readStepRuns(server)).toEqual([]);

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(60);

    expect(server.runLogApi.starts).toHaveLength(1);
    expect(readStepRuns(server)).toEqual([
      {
        outcome: 'incomplete',
        steps: ['Make bed done', 'Shower done', 'Get dressed interrupted'],
      },
    ]);
    expect(server.runLogApi.ends[0]?.stepRuns[2]?.realSeconds).toBe(30);

    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByRole('heading', { name: 'Get dressed' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(5:00|4:59)$/);

    await openRunRows(user, 'Next Stretch');

    expect(screen.getByRole('heading', { name: 'Step 1 of 2' })).toBeOnTheScreen();
  });
});
