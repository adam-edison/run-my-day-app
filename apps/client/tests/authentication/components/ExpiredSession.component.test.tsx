import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toTaskAdded } from '../../_fixtures/history/task-events';
import { openAddWindow } from '../../_fixtures/task/add-window';

describe('an expired session', () => {
  it('opens sign-in, then returns to the task screen with the typed title', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const clients = createAppClientsFake({ authentication, session });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks');
    await screen.findByText('No tasks yet.');
    await user.type(await openAddWindow(user), 'Call the bank');

    await act(async () => session.publish('signed-out'));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');
    expect(screen.queryByLabelText('Task title')).toBeNull();

    await user.type(screen.getByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByLabelText('Task title')).toHaveDisplayValue('Call the bank');
    expect(screen).toHavePathname('/tasks');
  });

  it('opens sign-in without keeping the typed title after a chosen sign-out elsewhere', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const clients = createAppClientsFake({ authentication, session });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks');
    await screen.findByText('No tasks yet.');
    await user.type(await openAddWindow(user), 'Call the bank');

    clients.rememberedSignIn.remove();
    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Task' }));

    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
  });

  it('returns to History with its rows after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T05:00:00.000Z')]);
    const clients = createAppClientsFake({ authentication, session, historyApi });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/history');
    await screen.findByRole('button', { name: /Pay rent, Added/ });

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
    expect(screen).toHavePathname('/history');
  });
});
