import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  openSignedInApp,
  openSignedInRun,
  toMorningRoutine,
  toRunnableTask,
} from '../../_fixtures/routine-run/signed-in-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';
import { chooseView } from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Skipped view after you skip a task in a run', () => {
  it('shows the skipped task at once without a connection, and again after a reload', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const dress = toRunnableTask(2, 'Dress');
    const routines = [toMorningRoutine([shower, dress])];
    const server = new DeviceServerFake({ tasks: [shower, dress], routines });
    const database = await openDeviceDatabase();
    await openSignedInRun(database, server);
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('button', { name: 'Skip' }));
    await act(async () => router.push('/tasks'));
    await chooseView(user, 'Skipped');

    expect(await screen.findByRole('link', { name: 'Shower, Skipped by you' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Dress/ })).toBeNull();
    expect(server.runLogApi.ends).toEqual([]);

    await screen.unmount();
    await openSignedInApp(database, server, '/tasks');
    await chooseView(user, 'Skipped');

    expect(await screen.findByRole('link', { name: 'Shower, Skipped by you' })).toBeOnTheScreen();
  });

  it('leaves the task out when you archive it, and shows it again after Undo', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const routines = [toMorningRoutine([shower])];
    const server = new DeviceServerFake({ tasks: [shower], routines });
    await openSignedInRun(await openDeviceDatabase(), server);
    await user.press(screen.getByRole('button', { name: 'Skip' }));
    await passSeconds(3);
    await act(async () => router.push('/tasks'));
    await chooseView(user, 'Skipped');

    const row = await screen.findByRole('link', { name: 'Shower, Skipped by you' });
    await user.longPress(row, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Archive' }));

    expect(await screen.findByText('Nothing was skipped.')).toBeOnTheScreen();

    await user.press(await screen.findByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('link', { name: 'Shower, Skipped by you' })).toBeOnTheScreen();
    expect(server.runLogApi.ends).toHaveLength(1);
  });

  it('shows the task on another device that has the view open', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const routines = [toMorningRoutine([shower])];
    const server = new DeviceServerFake({ tasks: [shower], routines });
    await openSignedInRun(await openDeviceDatabase(), server);
    await user.press(screen.getByRole('button', { name: 'Skip' }));
    await passSeconds(3);
    const [end] = server.runLogApi.ends.splice(0);
    await screen.unmount();
    await openSignedInApp(await openDeviceDatabase(), server, '/tasks');
    await chooseView(user, 'Skipped');
    const emptyText = await screen.findByText('Nothing was skipped.');

    server.runLogApi.ends.push(end!);
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await passSeconds(3);

    expect(emptyText).not.toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Shower, Skipped by you' })).toBeOnTheScreen();
  });

  it('shows only the skipped tasks that match your search', async () => {
    const user = userEvent.setup();
    const shower = toRunnableTask(1, 'Shower');
    const dress = toRunnableTask(2, 'Dress');
    const dressShoes = toRunnableTask(3, 'Clean the dress shoes');
    const routines = [toMorningRoutine([shower, dress])];
    const server = new DeviceServerFake({ tasks: [shower, dress, dressShoes], routines });
    await openSignedInRun(await openDeviceDatabase(), server);
    await user.press(screen.getByRole('button', { name: 'Skip' }));
    await passSeconds(1);
    await user.press(screen.getByRole('button', { name: 'Skip' }));
    await passSeconds(3);
    await act(async () => router.push('/tasks'));
    await chooseView(user, 'Skipped');
    await screen.findByRole('link', { name: 'Shower, Skipped by you' });

    await user.press(screen.getByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), 'dress');
    await passSeconds(1);

    expect(await screen.findByRole('link', { name: 'Dress, Skipped by you' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Shower/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Clean the dress shoes/ })).toBeNull();
  });
});
