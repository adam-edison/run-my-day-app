import { act, screen, userEvent } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { CrashingAuthenticationFake } from '../../_fakes/authentication/crashing-authentication.fake';
import { HeldAuthenticationFake } from '../../_fakes/authentication/held-authentication.fake';
import { LateSignInAuthenticationFake } from '../../_fakes/authentication/late-sign-in-authentication.fake';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { UnreachableAuthenticationFake } from '../../_fakes/authentication/unreachable-authentication.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import { submitSignIn, tapSignIn } from '../../_fixtures/authentication/sign-in-form';

describe('SignInScreen', () => {
  describe('when the server accepts the sign-in', () => {
    it('sends the email and password', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      expect(authentication.signInRequests).toContainEqual({
        credentials,
        signal: expect.any(AbortSignal),
      });
    });

    it('signs in with Enter in the password field', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([credentials]);
      const user = userEvent.setup();
      await openAuthenticationForm(createAppClientsFake({ authentication }), '/sign-in');
      await user.type(screen.getByLabelText('Email'), credentials.email);

      const password = screen.getByLabelText('Password');
      await user.type(password, credentials.password, { submitEditing: true });

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('opens the home screen', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      const saved = clients.rememberedSignIn.isSaved();
      expect(saved).toBe(true);
    });

    it('keeps the email and password while the screen is still mounted after sign-in', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([credentials]);
      const authenticationEffects = { afterSignIn: jest.fn(), afterSignOut: jest.fn() };
      const clients = createAppClientsFake({ authentication });

      await submitSignIn({ ...clients, authenticationEffects }, credentials);

      expect(authenticationEffects.afterSignIn).toHaveBeenCalledTimes(1);
      expect(screen.getByLabelText('Email')).toHaveDisplayValue(credentials.email);
      expect(screen.getByLabelText('Password')).toHaveDisplayValue(credentials.password);
    });
  });

  describe('when the server refuses the sign-in', () => {
    it('shows the message of the server', async () => {
      const clients = createAppClientsFake();
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      await submitSignIn(clients, credentials);

      const message = await screen.findByText('The email or password is wrong.');
      expect(message).toBeOnTheScreen();
    });

    it('stays on the sign-in screen', async () => {
      const clients = createAppClientsFake();
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      await submitSignIn(clients, credentials);

      expect(screen.getByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    });

    it('does not remember the sign-in', async () => {
      const clients = createAppClientsFake();
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      await submitSignIn(clients, credentials);

      const saved = clients.rememberedSignIn.isSaved();
      expect(saved).toBe(false);
    });

    it('keeps the email and password after a rejected sign-in', async () => {
      const clients = createAppClientsFake();
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      await submitSignIn(clients, credentials);

      expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is wrong.');
      expect(screen.getByLabelText('Email')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password')).toHaveDisplayValue('a-long-test-password');
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new UnreachableAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      const message = await screen.findByText('The server cannot be reached.');
      expect(message).toBeOnTheScreen();
    });

    it('clears the message on a retry', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new HeldAuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);
      await act(async () => authentication.releaseAnswers({ serverReachable: false }));
      await screen.findByText('The server cannot be reached.');

      await tapSignIn();

      const message = screen.queryByText('The server cannot be reached.');
      expect(message).toBeNull();

      await act(async () => authentication.releaseAnswers());
    });

    it('shows the error and enables retry when the server is unreachable', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new UnreachableAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      expect(await screen.findByRole('alert')).toHaveTextContent('The server cannot be reached.');
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
      expect(screen.getByLabelText('Email')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password')).toHaveDisplayValue(credentials.password);
    });
  });

  describe('when the first request is still running', () => {
    it('aborts the request on leaving and ignores a late success', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new LateSignInAuthenticationFake();
      const rememberedSignIn = new RememberedSignInFake();
      const clients = createAppClientsFake({ authentication, rememberedSignIn });
      await submitSignIn(clients, credentials);
      const signal = authentication.signInRequests[0]?.signal;

      await testRouter.replace('/create-account');
      const abortedOnLeaving = signal?.aborted;
      await act(async () => authentication.releaseSuccess());

      expect(abortedOnLeaving).toBe(true);
      expect(rememberedSignIn.saveCount).toBe(0);
      expect(screen.getByRole('heading', { name: 'Create an account' })).toBeOnTheScreen();
      expect(screen.queryByText('Home screen')).toBeNull();
    });

    it('ignores Enter in the password field', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new HeldAuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);
      const user = userEvent.setup();
      const passwordField = screen.getByLabelText('Password');
      await user.type(passwordField, '', { submitEditing: true });

      expect(authentication.signInRequests).toHaveLength(1);

      await act(async () => authentication.releaseAnswers());
    });

    it('shows a busy and disabled button', async () => {
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new HeldAuthenticationFake([credentials]);
      const clients = createAppClientsFake({ authentication });

      await submitSignIn(clients, credentials);

      const busyButton = screen.getByRole('button', {
        name: 'Authenticating...',
        busy: true,
        disabled: true,
      });
      expect(busyButton).toBeOnTheScreen();

      await act(async () => authentication.releaseAnswers());
    });
  });

  it('shows an unexpected sign-in error on the error screen', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const failure = new Error('Unexpected failure');
    const authentication = new CrashingAuthenticationFake(failure);
    const clients = createAppClientsFake({ authentication });
    const reportError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await submitSignIn(clients, credentials);

    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Error: Unexpected failure' })).toBeOnTheScreen();
    expect(reportError.mock.calls).toEqual([['Caught error:', failure, expect.anything()]]);
  });

  describe('with empty fields', () => {
    it('shows the fields to fill in', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();

      const message = await screen.findByText('Fill in: Email, Password');
      expect(message).toBeOnTheScreen();
    });

    it('sends no request', async () => {
      const authentication = new AuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();

      expect(authentication.signInRequests).toEqual([]);
    });
  });

  describe('when the user presses the eye button', () => {
    it('shows the password, then hides it again', async () => {
      await openAuthenticationForm(createAppClientsFake(), '/sign-in');
      const user = userEvent.setup();

      await user.press(screen.getByRole('button', { name: 'Show password' }));

      expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);

      await user.press(screen.getByRole('button', { name: 'Hide password' }));

      expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
    });
  });
});
