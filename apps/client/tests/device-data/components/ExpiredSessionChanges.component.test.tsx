import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('changes on the device when the session expires', () => {
  it('keeps an offline edit and an offline task through an expired session, and sends both after signing in again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(taskId, 'Call the bank', 'ready')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Call the bank' });

    await act(async () => server.connectionEvents.change(false));
    server.expireSession();
    await user.press(screen.getByRole('link', { name: 'Call the bank' }));
    await user.type(await screen.findByLabelText('Title'), ' today');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });

    expect(await screen.findByRole('link', { name: 'Call the bank today' })).toBeOnTheScreen();
    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Call the bank']);

    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('link', { name: 'Call the bank today' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.title)).toEqual([
      'Call the bank today',
      'Pay rent',
    ]);
  });

  it('saves a new task on the device when the session expired, and sends it with its status and priority after signing in', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake();
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByText('No tasks yet.');
    await user.type(await openAddWindow(user), 'Call the bank');
    await user.press(screen.getByRole('button', { name: 'Status, Inbox' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Priority' }));
    await user.press(await screen.findByRole('menuitem', { name: 'P1 - Urgent' }));

    server.expireSession();
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');
    expect(server.taskApi.tasks).toEqual([]);

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen).toHavePathname('/tasks');
    const bank = await screen.findByRole('link', { name: 'Call the bank' });
    expect(within(bank).getByLabelText('Started')).toBeOnTheScreen();
    expect(server.taskApi.tasks).toMatchObject([
      { title: 'Call the bank', status: 'started', priority: 'urgent' },
    ]);
  });

  it('adds two tasks with the same title', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake();
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByText('No tasks yet.');

    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });
    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getAllByRole('link', { name: 'Pay rent' })).toHaveLength(2);
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pay rent', 'Pay rent']);
  });
});
