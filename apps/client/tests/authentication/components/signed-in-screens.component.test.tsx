import { act } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createSessionFake } from '../../_fixtures/authentication/session.fake';
import { openProtectedApp } from '../../_fixtures/authentication/app-routes';

describe('signed-in screens', () => {
  it('opens home when the session check confirms a sign-in', async () => {
    const clients = createAppClientsFake();

    const session = createSessionFake('unconfirmed');
    clients.authentication.session = session;
    clients.rememberedSignIn.isSaved.mockReturnValue(false);
    await openProtectedApp(clients);
    expect(screen.getByText('Sign-in screen')).toBeOnTheScreen();

    await act(async () => session.publish('signed-in'));
    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
  });

  describe('with a session', () => {
    it('shows the home screen and remembers the sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('signed-in');
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
      expect(clients.rememberedSignIn.save).toHaveBeenCalled();
    });

    it('shows home at /sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('signed-in');
      await openProtectedApp(clients, '/sign-in');
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });
  });

  describe('with no session', () => {
    it('shows the sign-in screen and forgets the sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('signed-out');
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
      expect(clients.rememberedSignIn.remove).toHaveBeenCalled();
    });
  });

  describe('with an unconfirmed session', () => {
    it('shows home with a remembered sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('unconfirmed');
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('shows sign-in without remembered sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('unconfirmed');
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      const clients = createAppClientsFake();

      clients.authentication.session = createSessionFake('unconfirmed');
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.remove).not.toHaveBeenCalled();
    });
  });
});
