import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ClockClient } from '../../../src/clock/api/clock.client';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  changeRunsOnLaptop,
  laptopId,
  runOnLaptop,
  toMorningRun,
} from '../../_fixtures/routine-run/laptop-run';
import {
  morningId,
  openSignedInApp,
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';
import { openAddWindow } from '../../_fixtures/task/add-window';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the phone while a routine runs on the laptop', () => {
  it('shows the bar again after a reload without a connection', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    const database = await openDeviceDatabase();
    await openSignedInApp(database, server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await screen.unmount();
    await act(async () => server.connectionEvents.change(false));
    await openSignedInApp(database, server, '/tasks');

    expect(await screen.findByLabelText('Morning routine on another device')).toBeOnTheScreen();
  });

  it('adds a task and keeps the bar, and the run stays on the laptop', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    const run = toMorningRun([shower], 120);
    runOnLaptop(server, [run]);
    await openSignedInApp(await openDeviceDatabase(), server, '/tasks');
    await screen.findByLabelText('Morning routine on another device');

    await user.type(await openAddWindow(user), 'Buy stamps');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await passSeconds(3);

    expect(server.taskApi.tasks.map(task => task.title)).toContain('Buy stamps');
    expect(screen.getByLabelText('Morning routine on another device')).toBeOnTheScreen();
    expect(server.runningDeviceApi.stored).toMatchObject({ deviceId: laptopId, runs: [run] });
  });

  it('shows the bar again after the session expired and you signed in', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await act(async () => server.session.publish('signed-out'));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Morning routine on another device')).not.toBeOnTheScreen();

    await act(async () => server.signIn());

    expect(await screen.findByLabelText('Morning routine on another device')).toBeOnTheScreen();
  });

  it('goes back to the routines when its run page is opened again, and the run stays on the laptop', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');
    await screen.findByLabelText('Morning routine on another device');

    await act(async () => router.push(`/routines/${morningId}/run`));
    await passSeconds(3);

    expect(screen).toHavePathname('/routines');
    expect(screen.getByLabelText('Morning routine on another device')).toBeOnTheScreen();
    expect(server.runningDeviceApi.stored?.deviceId).toBe(laptopId);
    expect(server.runLogApi.starts).toEqual([]);
  });

  it('runs a routine here that was deleted after it started on the laptop', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({ tasks: [shower] });
    runOnLaptop(server, [toMorningRun([shower], 120)]);
    await openSignedInApp(await openDeviceDatabase(), server, '/routines');

    await user.press(await screen.findByRole('button', { name: 'Run here' }));
    await screen.findByLabelText('Current step');

    expect(screen.getByRole('heading', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
  });
});

describe('the phone while it runs a routine', () => {
  it('sends its run again after the server failed', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    server.fail('saveRunningDevice');
    await openSignedInRun(await openDeviceDatabase(), server);
    await passSeconds(5);

    expect(server.runningDeviceApi.stored).toBeNull();

    server.accept('saveRunningDevice');
    await passSeconds(60);

    expect(server.runningDeviceApi.stored?.runs).toMatchObject([
      { routineName: 'Morning routine' },
    ]);
  });

  it('lets its screen turn off when the laptop takes the run over', async () => {
    const shower = toRunnableTask(1, 'Shower');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toMorningRoutine([shower])],
    });
    const screenWakeLock = new ScreenWakeLockFake();
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server, new ClockClient());
    await openSignedInScreens({ ...clients, screenWakeLock }, `/routines/${morningId}/run`);
    await screen.findByLabelText('Current step');
    await passSeconds(5);
    const eventsOnThePhone = [...screenWakeLock.events];

    await changeRunsOnLaptop(server, server.runningDeviceApi.stored?.runs ?? []);

    expect({ eventsOnThePhone, eventsAfterTheMove: screenWakeLock.events }).toEqual({
      eventsOnThePhone: ['taken 1'],
      eventsAfterTheMove: ['taken 1', 'released 1'],
    });
  });
});
