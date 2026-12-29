import { screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  changeRunsOnLaptop,
  runOnLaptop,
  toMorningRun,
} from '../../_fixtures/routine-run/laptop-run';
import { openSignedInApp, toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a task that runs on the laptop', () => {
  it('moves to the phone with "Run here", and leaves its page when the laptop takes it back', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({ tasks: [shower], routines: [] });
    const run = {
      ...toMorningRun([shower], 120),
      source: { type: 'task' as const, id: shower.id },
      name: 'Shower',
    };
    runOnLaptop(server, [run]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    const bar = await screen.findByLabelText('Shower on another device');
    await user.press(within(bar).getByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');

    expect(screen).toHavePathname(`/tasks/${shower.id}/run`);
    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();

    await passSeconds(2);
    await changeRunsOnLaptop(server, [run]);

    expect(await screen.findByLabelText('Shower on another device')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Current step')).not.toBeOnTheScreen();
    expect(screen).toHavePathname('/routines');
  });
});
