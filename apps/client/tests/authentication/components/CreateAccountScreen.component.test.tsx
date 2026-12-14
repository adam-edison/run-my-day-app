import { act, screen } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { HeldAuthenticationFake } from '../../_fakes/authentication/held-authentication.fake';
import { LongerPasswordAuthenticationFake } from '../../_fakes/authentication/longer-password-authentication.fake';
import { PasswordStrengthFake } from '../../_fakes/authentication/password-strength.fake';
import { UnreachableAuthenticationFake } from '../../_fakes/authentication/unreachable-authentication.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import {
  submitNewAccount,
  tapCreateAccount,
  typePassword,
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

  describe('with a password of 8 characters', () => {
    it('names the length rule for the password field', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('password');

      expect(screen.getByText('Use at least 16 characters.')).toBeOnTheScreen();
      expect(screen.getByLabelText('Password')).toHaveProp(
        'accessibilityHint',
        'Use at least 16 characters.'
      );
    });

    it('shows the length rule and the strength meter above the password field', async () => {
      const passwordStrength = new PasswordStrengthFake({ password: 0 });
      const clients = createAppClientsFake({ passwordStrength });

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('password');
      await screen.findByText('Strength: Very weak');

      const page = JSON.stringify(screen.toJSON());
      const fieldAt = page.indexOf('"aria-label":"Password"');
      expect(page.indexOf('Use at least 16 characters.')).toBeLessThan(fieldAt);
      expect(page.indexOf('Strength: Very weak')).toBeLessThan(fieldAt);
    });

    it('sends no request when Create account is pressed', async () => {
      const authentication = new AuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'x'.repeat(8),
      });

      expect(screen.getByText('Use at least 16 characters.')).toBeOnTheScreen();
      expect(authentication.signUpRequests).toEqual([]);
    });
  });

  describe('with a password of 129 characters', () => {
    it('names the maximum length for the password field', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('x'.repeat(129));

      expect(screen.getByText('Use at most 128 characters.')).toBeOnTheScreen();
    });
  });

  describe('strength meter', () => {
    it('shows Very weak for a password the estimator scores 0', async () => {
      const passwordStrength = new PasswordStrengthFake({ password: 0 });
      const clients = createAppClientsFake({ passwordStrength });

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('password');

      expect(await screen.findByText('Strength: Very weak')).toBeOnTheScreen();
    });

    it('shows Very strong for a password the estimator scores 4', async () => {
      const passwordStrength = new PasswordStrengthFake({ 'correct horse battery staple': 4 });
      const clients = createAppClientsFake({ passwordStrength });

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('correct horse battery staple');

      expect(await screen.findByText('Strength: Very strong')).toBeOnTheScreen();
    });

    it('shows no meter before a password is typed', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');

      expect(screen.queryByText(/^Strength:/)).not.toBeOnTheScreen();
    });
  });

  describe('when the server refuses the password', () => {
    it('shows the server reason for the password field instead of a general message', async () => {
      const authentication = new LongerPasswordAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      const message = 'This password is too short. Use a longer password.';
      expect(await screen.findByText(message)).toBeOnTheScreen();
      expect(screen.getByLabelText('Password')).toHaveProp('accessibilityHint', message);
      expect(screen.queryByText('The server could not complete the request.')).toBeNull();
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
    it('shows that the account is being created', async () => {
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
