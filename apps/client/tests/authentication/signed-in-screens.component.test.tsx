import { act } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { createAppClientsFake } from '../_fixtures/app-clients.fake';
import { openProtectedApp } from '../_fixtures/authentication/app-routes';

const clients = createAppClientsFake();

const SIGNED_IN = { data: { user: {} }, isPending: false, error: null };
const SIGNED_OUT = { data: null, isPending: false, error: null };
const SESSION_ENDED = { data: null, isPending: false, error: { status: 401 } };
const CHECKING = { data: null, isPending: true, error: null };
const UNREACHABLE = { data: null, isPending: false, error: {} };
const UNREACHABLE_AFTER_SESSION = { data: { user: {} }, isPending: false, error: {} };

beforeEach(() => {
  jest.resetAllMocks();
  clients.authentication.session.subscribe.mockReturnValue(jest.fn());
});

describe('signed-in screens', () => {
  it('opens home when the session check confirms a sign-in', async () => {
    const { session } = clients.authentication;
    session.getSnapshot.mockReturnValue({ data: null, isPending: true, error: null });
    clients.rememberedSignIn.isSaved.mockReturnValue(false);
    await openProtectedApp(clients);
    expect(screen.getByText('Sign-in screen')).toBeOnTheScreen();

    const onChange = session.subscribe.mock.calls[0]?.[0];
    session.getSnapshot.mockReturnValue({ data: { user: {} }, isPending: false, error: null });
    await act(async () => onChange?.());
    expect(await screen.findByText('Home screen')).toBeOnTheScreen();
  });

  describe('with a session', () => {
    it('shows the home screen', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SIGNED_IN);
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SIGNED_IN);
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.save).toHaveBeenCalled();
    });

    it('shows home at /sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SIGNED_IN);
      await openProtectedApp(clients, '/sign-in');
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });
  });

  describe('with no session', () => {
    it('shows the sign-in screen', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SIGNED_OUT);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('forgets the sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SIGNED_OUT);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.remove).toHaveBeenCalled();
    });
  });

  describe('when the server ended the session', () => {
    it('shows the sign-in screen', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SESSION_ENDED);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('forgets the sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(SESSION_ENDED);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.remove).toHaveBeenCalled();
    });
  });

  describe('when the session validity check is running', () => {
    it('shows home with a remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(CHECKING);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('shows sign-in without remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(CHECKING);
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(CHECKING);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.remove).not.toHaveBeenCalled();
    });
  });

  describe('when the server cannot be reached', () => {
    it('shows home with a remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(UNREACHABLE);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('shows sign-in without remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(UNREACHABLE);
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(UNREACHABLE);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      expect(clients.rememberedSignIn.remove).not.toHaveBeenCalled();
    });
  });

  describe('when a session validity check fails after an earlier session', () => {
    it('shows home with a remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(UNREACHABLE_AFTER_SESSION);
      clients.rememberedSignIn.isSaved.mockReturnValue(true);
      await openProtectedApp(clients);
      const homeScreen = screen.getByText('Home screen');
      expect(homeScreen).toBeOnTheScreen();
    });

    it('shows sign-in without remembered sign-in', async () => {
      clients.authentication.session.getSnapshot.mockReturnValue(UNREACHABLE_AFTER_SESSION);
      clients.rememberedSignIn.isSaved.mockReturnValue(false);
      await openProtectedApp(clients);
      const signInScreen = screen.getByText('Sign-in screen');
      expect(signInScreen).toBeOnTheScreen();
    });
  });
});
