import { screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  changeRunsOnLaptop,
  laptopId,
  runOnLaptop,
  toMorningRun,
} from '../../_fixtures/routine-run/laptop-run';
import {
  openSignedInApp,
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, getTimeLeft, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a routine that runs on the laptop', () => {
  it('shows only its name on the phone, and moves to the phone at the same time left', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    const bar = await screen.findByLabelText('Morning routine on another device');

    expect(bar).toHaveTextContent('Morning routineon another deviceRun here');
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();

    await passSeconds(20);
    await user.press(within(bar).getByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^2:(40|39|38)$/);
    expect(screen.queryByLabelText('Morning routine on another device')).not.toBeOnTheScreen();

    await passSeconds(2);

    expect(server.runningDeviceApi.stored?.deviceId).not.toBe(laptopId);
    expect(server.runningDeviceApi.stored?.runs).toMatchObject([
      { routineName: 'Morning routine', pausedAt: null },
    ]);
  });

  it('has a bar for each run of the laptop, and runs the pressed one on the phone', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    const run = toMorningRun([shower], 120);
    const laundry = {
      ...run,
      runId: '1a2b3c4d-0000-4000-8000-000000000001',
      routineName: 'Laundry',
      pausedAt: Date.now() - 60_000,
    };
    const errands = {
      ...run,
      runId: '1a2b3c4d-0000-4000-8000-000000000002',
      routineName: 'Errands',
      pausedAt: Date.now() - 30_000,
    };
    runOnLaptop(server, [laundry, errands, run]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    await screen.findByLabelText('Morning routine on another device');
    const bars = screen.getAllByLabelText(/ on another device$/);

    expect(bars.map(bar => bar.props['aria-label'] ?? bar.props.accessibilityLabel)).toEqual([
      'Morning routine on another device',
      'Errands paused on another device',
      'Laundry paused on another device',
    ]);

    const laundryBar = within(screen.getByLabelText('Laundry paused on another device'));
    await user.press(laundryBar.getByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');

    expect(screen.getByText('Laundry')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Morning routine')).toBeOnTheScreen();
  });

  it('goes on after "Run here" with the time left that it had when it was paused on the laptop', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    const run = { ...toMorningRun([shower], 120), pausedAt: Date.now() };
    runOnLaptop(server, [run]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    const bar = await screen.findByLabelText('Morning routine paused on another device');
    await user.press(within(bar).getByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');
    await passSeconds(30);

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^2:(30|29|28)$/);
  });

  it('leaves the run page of the phone without ending the run, when the laptop takes it over', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    await openSignedInRun(await openDeviceDatabase(), server);
    await passSeconds(5);
    const runs = server.runningDeviceApi.stored?.runs ?? [];

    await changeRunsOnLaptop(server, runs);

    expect(screen).toHavePathname('/routines');
    expect(screen.getByLabelText('Morning routine on another device')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Current step')).not.toBeOnTheScreen();

    await passSeconds(400);

    expect(server.runLogApi.ends).toEqual([]);
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready']);
    expect(server.runningDeviceApi.stored?.deviceId).toBe(laptopId);
  });

  it('takes its bar away when the run ends on the laptop', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await changeRunsOnLaptop(server, []);

    expect(screen.queryByLabelText('Morning routine on another device')).not.toBeOnTheScreen();
  });

  it('moves to the phone and pauses there when the phone starts Stretch', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const hamstrings = toRunnableTask(2, 'Hamstrings');
    const stretchId = '4d0c9e5a-2b3c-4d4e-9f5a-6b7c8d9e0f1a';
    const server = new DeviceServerFake({
      tasks: [shower, hamstrings],
      routines: [toMorningRoutine([shower]), toRoutine(stretchId, 'Stretch', [hamstrings])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await user.press(screen.getByRole('button', { name: 'Start Stretch' }));
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Hamstrings' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Morning routine')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Morning routine on another device')).not.toBeOnTheScreen();

    await passSeconds(2);

    expect(server.runningDeviceApi.stored?.deviceId).not.toBe(laptopId);
    expect(server.runningDeviceApi.stored?.runs).toHaveLength(2);
  });

  it('goes on at its step when the phone starts the same routine', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const stretch = toRunnableTask(2, 'Stretch');
    const server = new DeviceServerFake({
      tasks: [shower, stretch],
      routines: [toMorningRoutine([shower, stretch])],
    });
    const run = { ...toMorningRun([shower, stretch], 60), currentIndex: 1 };
    runOnLaptop(server, [run]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await user.press(screen.getByRole('button', { name: 'Start Morning routine' }));
    await screen.findByLabelText('Current step');

    expect(getCurrentStep().getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(4:00|3:59)$/);
    expect(screen.queryByLabelText(/^Paused /)).not.toBeOnTheScreen();
    expect(server.runLogApi.starts).toEqual([]);
  });

  it('moves to the phone with the last read runs when the phone has no connection', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    const runHere = await screen.findByRole('button', { name: 'Run here' });
    server.fail('readRunningDevice');

    await user.press(runHere);

    expect(await screen.findByLabelText('Current step')).toBeOnTheScreen();
  });
});
