import { screen, userEvent } from '@testing-library/react-native';

import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import { holdAuthenticationAnswer } from '../../_fixtures/authentication/authentication-answer';
import { submitSignIn, tapSignIn } from '../../_fixtures/authentication/sign-in-form';

describe('SignInScreen', () => {
  describe('when the server accepts the sign-in', () => {
    it('sends the email and password', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'succeeded' });

      await submitSignIn(clients, credentials);

      expect(signIn).toHaveBeenCalledWith(credentials, expect.any(AbortSignal));
    });

    it('opens the home screen', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'succeeded' });

      await submitSignIn(clients, credentials);

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'succeeded' });

      await submitSignIn(clients, credentials);

      expect(clients.rememberedSignIn.save).toHaveBeenCalled();
    });
  });

  describe('when the server refuses the sign-in', () => {
    it('shows the message of the server', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'refused', reason: 'wrongCredentials' });

      await submitSignIn(clients, credentials);

      const message = await screen.findByText('The email or password is wrong.');
      expect(message).toBeOnTheScreen();
    });

    it('stays on the sign-in screen', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'refused', reason: 'wrongCredentials' });

      await submitSignIn(clients, credentials);

      expect(screen.getByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    });

    it('does not remember the sign-in', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'refused', reason: 'wrongCredentials' });

      await submitSignIn(clients, credentials);

      expect(clients.rememberedSignIn.save).not.toHaveBeenCalled();
    });

    it('keeps the email and password after a rejected sign-in', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValueOnce({ kind: 'refused', reason: 'wrongCredentials' });

      await submitSignIn(clients, credentials);

      expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is wrong.');
      expect(screen.getByLabelText('Email (required)')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password (required)')).toHaveDisplayValue(
        'a-long-test-password'
      );
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValue({ kind: 'serverUnreachable' });

      await submitSignIn(clients, credentials);

      const message = await screen.findByText('The server cannot be reached.');
      expect(message).toBeOnTheScreen();
    });

    it('clears the message on a retry', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValueOnce({ kind: 'serverUnreachable' });

      await submitSignIn(clients, credentials);
      await screen.findByText('The server cannot be reached.');
      const answerRequest = holdAuthenticationAnswer(signIn, { kind: 'succeeded' });

      await tapSignIn();

      const message = screen.queryByText('The server cannot be reached.');
      expect(message).toBeNull();

      await answerRequest();
    });

    it('shows the error and enables retry when the server is unreachable', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      signIn.mockResolvedValueOnce({ kind: 'serverUnreachable' });

      await submitSignIn(clients, credentials);

      expect(screen.getByRole('alert')).toHaveTextContent('The server cannot be reached.');
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
      expect(screen.getByLabelText('Email (required)')).toHaveDisplayValue('ada@example.com');
    });
  });

  describe('when the first request is still running', () => {
    it('ignores Enter in the password field', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const answerRequest = holdAuthenticationAnswer(signIn, { kind: 'succeeded' });

      await submitSignIn(clients, credentials);
      const user = userEvent.setup();
      const passwordField = screen.getByLabelText('Password (required)');
      await user.type(passwordField, '', { submitEditing: true });

      expect(signIn).toHaveBeenCalledTimes(1);

      await answerRequest();
    });

    it('shows a busy and disabled button', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      const answerRequest = holdAuthenticationAnswer(signIn, { kind: 'succeeded' });

      await submitSignIn(clients, credentials);

      const busyButton = screen.getByRole('button', {
        name: 'Authenticating...',
        busy: true,
        disabled: true,
      });
      expect(busyButton).toBeOnTheScreen();

      await answerRequest();
    });
  });

  describe('with empty fields', () => {
    it('shows the fields to fill in', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();

      const message = screen.getByText('Fill in: Email, Password');
      expect(message).toBeOnTheScreen();
    });

    it('sends no request', async () => {
      const clients = createAppClientsFake();
      const { signIn } = clients.authentication;

      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();

      expect(signIn).not.toHaveBeenCalled();
    });
  });
});
