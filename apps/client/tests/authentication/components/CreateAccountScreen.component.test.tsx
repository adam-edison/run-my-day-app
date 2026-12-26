import { act, screen } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { HeldAuthenticationFake } from '../../_fakes/authentication/held-authentication.fake';
import { UnreachableAuthenticationFake } from '../../_fakes/authentication/unreachable-authentication.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import {
  submitNewAccount,
  tapCreateAccount,
} from '../../_fixtures/authentication/create-account-form';

describe('CreateAccountScreen', () => {
  describe('with empty fields', () => {
    it('shows the fields to fill in', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');
      await tapCreateAccount();

      const message = screen.getByText('Fill in: Name, Email, Password');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server creates the account', () => {
    it('sends the name, email, and password', async () => {
      const authentication = new AuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(authentication.signUpRequests).toContainEqual({
        account: { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' },
        signal: expect.any(AbortSignal),
      });
    });

    it('opens the home screen', async () => {
      const clients = createAppClientsFake();

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      const clients = createAppClientsFake();

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      const saved = clients.rememberedSignIn.isSaved();
      expect(saved).toBe(true);
    });
  });

  describe('when the request is still running', () => {
    it('shows that the account is being created, and disables the link to sign-in', async () => {
      const authentication = new HeldAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(
        screen.getByRole('button', { name: 'Creating your account...', busy: true, disabled: true })
      ).toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Sign in' })).toBeDisabled();

      await act(async () => authentication.releaseAnswers());
    });
  });

  describe('when the server refuses the account', () => {
    it('shows the server message and keeps the form fields', async () => {
      const account = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([account]);
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, account);

      const message = await screen.findByText('An account with this email already exists.');
      expect(message).toBeOnTheScreen();
      expect(screen.getByLabelText('Name')).toHaveDisplayValue('Ada');
      expect(screen.getByLabelText('Email')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password')).toHaveDisplayValue('a-long-test-password');
    });

    it('does not remember the sign-in', async () => {
      const account = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new AuthenticationFake([account]);
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, account);

      const saved = clients.rememberedSignIn.isSaved();
      expect(saved).toBe(false);
    });
  });

  describe('when the server does not answer', () => {
    it('explains that the account may exist and keeps the form fields', async () => {
      const account = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };
      const authentication = new UnreachableAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, account);

      const message = await screen.findByText(
        'The server cannot be reached. ' +
          'Your account may already exist. Try again. ' +
          'If the email is already used, sign in instead.'
      );
      expect(message).toBeOnTheScreen();
      expect(screen.getByLabelText('Name')).toHaveDisplayValue(account.name);
      expect(screen.getByLabelText('Email')).toHaveDisplayValue(account.email);
      expect(screen.getByLabelText('Password')).toHaveDisplayValue(account.password);
    });
  });
});
