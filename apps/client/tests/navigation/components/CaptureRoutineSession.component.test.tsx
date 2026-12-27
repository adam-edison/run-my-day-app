import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('adding a routine while the session expires', () => {
  it('keeps the typed name in the window after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(createAppClientsFake({ authentication, session }), '/routines');
    await user.press(await screen.findByRole('button', { name: 'Add a routine' }));
    await user.type(screen.getByLabelText('Routine name'), 'Weekly review');

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByLabelText('Routine name')).toHaveDisplayValue('Weekly review');
    expect(screen).toHavePathname('/routines');
  });

  it('keeps a routine added after the session expired, and sends it once after signing in', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake();
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server);
    await openSignedInScreens(clients, '/routines');
    await screen.findByText('No routines yet.');
    await user.press(screen.getByRole('button', { name: 'Add a routine' }));
    server.expireSession();

    await user.type(screen.getByLabelText('Routine name'), 'Weekly review', {
      submitEditing: true,
    });
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(server.routineApi.savedRoutines).toEqual([]);

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(server.routineApi.savedRoutines.map(routine => routine.name)).toEqual(['Weekly review']);
    expect(await screen.findByRole('link', { name: 'Weekly review' })).toBeOnTheScreen();
  });
});
