import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { finishSteps, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

const cleaningId = '4d0c9e5a-2b3c-4d4e-9f5a-6b7c8d9e0f1a';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run with a routine inside the routine', () => {
  it('shows today as the last run of Cleaning routine, and sends each start and end once after a run without a connection', async () => {
    const user = userEvent.setup();
    const [makeBed, wipeCounter, shower] = [
      toRunnableTask(1, 'Make bed'),
      toRunnableTask(2, 'Wipe counter'),
      toRunnableTask(3, 'Shower'),
    ];
    const cleaning = toRoutine(cleaningId, 'Cleaning routine', [wipeCounter]);
    const morning = {
      ...toMorningRoutine([makeBed, shower]),
      entries: toRoutine('order', 'Order', [makeBed, cleaning, shower]).entries,
    };
    const server = new DeviceServerFake({
      tasks: [makeBed, wipeCounter, shower],
      routines: [morning, cleaning],
    });
    await openSignedInRun(await openDeviceDatabase(), server);
    await passSeconds(1);
    await act(async () => server.connectionEvents.change(false));
    for (let step = 1; step <= 3; step += 1) {
      await passSeconds(1);
      await finishSteps(user, 1);
    }
    await screen.findByText('Morning routine complete');

    expect(server.runLogApi.ends).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByRole('link', { name: /^Cleaning routine/ }));

    expect(await screen.findByLabelText('Last run, today')).toBeOnTheScreen();

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(5);

    expect(server.runLogApi.starts).toMatchObject([
      { routineName: 'Morning routine' },
      { routineName: 'Cleaning routine' },
    ]);
    expect(server.runLogApi.ends).toMatchObject([
      { routineName: 'Cleaning routine', outcome: 'complete' },
      { routineName: 'Morning routine', outcome: 'complete' },
    ]);
  });
});
