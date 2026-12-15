import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';

describe('sign-in after an expired session', () => {
  it('shows sign-in over the task screen and keeps the typed title after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const clients = createAppClientsFake({ authentication, session });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks');
    await screen.findByText('No tasks yet.');
    await user.type(screen.getByLabelText('Task title'), 'Call the bank');

    await act(async () => session.publish('signed-out'));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.queryByText('Create an account')).toBeNull();
    expect(clients.rememberedSignIn.isSaved()).toBe(false);

    await user.type(screen.getByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('unconfirmed'));

    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Call the bank');

    await act(async () => session.publish('signed-in'));

    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Call the bank');
    expect(screen).toHavePathname('/tasks');
    expect(clients.rememberedSignIn.isSaved()).toBe(true);
  });

  it('keeps sign-in open over the task screen after a wrong password', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const clients = createAppClientsFake({ authentication, session });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks');
    await screen.findByText('No tasks yet.');
    await user.type(screen.getByLabelText('Task title'), 'Call the bank');
    await act(async () => session.publish('signed-out'));

    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), 'a-wrong-password');
    await user.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Call the bank');
  });
});
