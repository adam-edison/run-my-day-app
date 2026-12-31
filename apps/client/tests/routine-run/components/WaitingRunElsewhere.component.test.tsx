import { screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { runOnLaptop, toMorningRun } from '../../_fixtures/routine-run/laptop-run';
import {
  openSignedInApp,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run on the laptop that waits for a task in the background', () => {
  it('opens on the phone with "Run here", with the time left and the buttons of Wash', async () => {
    const user = userEvent.setup();
    const laundry = toRunnableTask(1, 'Laundry');
    const server = new DeviceServerFake({
      tasks: [laundry],
      routines: [toMorningRoutine([laundry])],
    });
    const run = toMorningRun([laundry], 120);
    const { runId, source, name, timeZone, currentStartedAt, steps } = run;
    const [step] = steps;
    const wash = {
      id: `${runId}:laundry`,
      hostRunId: runId,
      origin: { runId, source, name, position: 0 },
      timeZone,
      steps: [{ ...step!, stepTitle: 'Wash', estimateSeconds: 1200, runsInBackground: true }],
      currentIndex: 0,
      startedAt: currentStartedAt,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      ends: [],
      skippedStepIds: [],
    };
    const waitingRun = { ...run, currentIndex: steps.length, awayTaskIds: [wash.id] };
    runOnLaptop(server, [waitingRun], [wash]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    const bar = await screen.findByLabelText('Morning routine on another device');
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeOnTheScreen();
    await user.press(within(bar).getByRole('button', { name: 'Run here' }));
    const waiting = await screen.findByLabelText('Waiting');

    expect(within(waiting).getByRole('heading', { name: 'Wash' })).toBeOnTheScreen();
    expect(within(waiting).getByRole('timer')).toHaveTextContent(/^(18:00|17:5\d)$/);
    expect(within(waiting).getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(within(waiting).getByRole('button', { name: 'Skip' })).toBeOnTheScreen();
  });
});
