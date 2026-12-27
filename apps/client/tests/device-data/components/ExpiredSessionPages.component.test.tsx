import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the open page when the session expires', () => {
  it('returns to the settings with the chosen day start, and saves it', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake();
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server);
    await openSignedInScreens(clients, '/settings/day-and-time');
    await user.press(await screen.findByRole('button', { name: 'Day starts at, 04:00' }));

    server.expireSession();
    await user.press(screen.getByRole('menuitem', { name: '06:00' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(screen).toHavePathname('/settings/day-and-time');
    expect(await screen.findByRole('button', { name: 'Day starts at, 06:00' })).toBeOnTheScreen();
    expect(screen.queryByText('Saving…')).toBeNull();
  });

  it('keeps a refused title while the sign-in page opens again, and saves it after signing in', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const server = new DeviceServerFake({ tasks: [toOneStepTask(id, 'Call the bank', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    const title = await screen.findByLabelText('Title');
    await act(() => jest.advanceTimersByTimeAsync(5000));

    server.expireSession();
    await user.type(title, ' today');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.title).toBe('Call the bank');

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), '/sign-in');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(server.taskApi.tasks[0]?.title).toBe('Call the bank today');
  });
});
