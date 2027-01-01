import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openProtectedApp, openSignedInScreens } from '../../_fixtures/authentication/app-routes';

describe('signed-in screens', () => {
  it('opens home when the session check confirms a sign-in', async () => {
    const session = new SessionFake('unconfirmed');
    const clients = createAppClientsFake({ session });

    await openProtectedApp(clients);

    expect(screen.getByText('Sign-in screen')).toBeOnTheScreen();

    await act(async () => session.publish('signed-in'));

    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
  });

  describe('with a session', () => {
    it('shows the home screen and remembers the sign-in', async () => {
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients);

      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
      const saved = clients.rememberedSignIn.isSaved();
      expect(saved).toBe(true);
    });

    it('shows home at /sign-in', async () => {
      const session = new SessionFake('signed-in');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients, '/sign-in');

      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });
  });

  describe('with no session', () => {
    it('shows sign-in when the user opens a task editor URL', async () => {
      const session = new SessionFake('signed-out');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients, '/tasks/a');

      expect(screen.getByText('Sign-in screen')).toBeOnTheScreen();
      expect(screen.queryByText('Task editor screen')).toBeNull();
    });

    it.each([
      ['a view', '/tasks/views/a/plan'],
      ['a block', '/blocks/a/plan'],
    ])('shows sign-in when the user opens the URL of the plan of %s', async (_name, address) => {
      const session = new SessionFake('signed-out');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients, address);

      expect(screen.getByText('Sign-in screen')).toBeOnTheScreen();
      expect(screen.queryByText('Plan screen')).toBeNull();
    });

    it('shows the sign-in screen and forgets the sign-in', async () => {
      const session = new SessionFake('signed-out');
      const rememberedSignIn = new RememberedSignInFake(true);
      const clients = createAppClientsFake({ session, rememberedSignIn });

      await openProtectedApp(clients);

      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
      const saved = rememberedSignIn.isSaved();
      expect(saved).toBe(false);
    });
  });

  describe('with an unconfirmed session', () => {
    it('keeps the sign-in fields when the session check finds no session', async () => {
      const session = new SessionFake('unconfirmed');
      const user = userEvent.setup();
      await openSignedInScreens(createAppClientsFake({ session }), '/sign-in');
      await user.type(screen.getByLabelText('Email'), 'grace@example.com');
      await user.type(screen.getByLabelText('Password'), 'a-long-test-password');

      await act(async () => session.publish('signed-out'));

      expect(screen.getByLabelText('Email')).toHaveDisplayValue('grace@example.com');
      expect(screen.getByLabelText('Password')).toHaveDisplayValue('a-long-test-password');
    });

    it('shows home with a remembered sign-in', async () => {
      const session = new SessionFake('unconfirmed');
      const rememberedSignIn = new RememberedSignInFake(true);
      const clients = createAppClientsFake({ session, rememberedSignIn });

      await openProtectedApp(clients);

      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('shows sign-in without remembered sign-in', async () => {
      const session = new SessionFake('unconfirmed');
      const clients = createAppClientsFake({ session });

      await openProtectedApp(clients);

      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      const session = new SessionFake('unconfirmed');
      const rememberedSignIn = new RememberedSignInFake(true);
      const clients = createAppClientsFake({ session, rememberedSignIn });

      await openProtectedApp(clients);

      const saved = rememberedSignIn.isSaved();
      expect(saved).toBe(true);
    });
  });
});
