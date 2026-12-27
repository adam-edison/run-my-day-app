import { screen, userEvent } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { LongerPasswordAuthenticationFake } from '../../_fakes/authentication/longer-password-authentication.fake';
import { PasswordStrengthFake } from '../../_fakes/authentication/password-strength.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import { submitNewAccount, typePassword } from '../../_fixtures/authentication/create-account-form';

describe('CreateAccountScreen password', () => {
  describe('before a password is typed', () => {
    it('shows the length rule as a hint, not an error', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');

      expect(screen.getByText('Use at least 16 characters.')).toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
      expect(screen.getByLabelText('Password')).toHaveProp(
        'accessibilityHint',
        'Use at least 16 characters.'
      );
    });

    it('shows the hint and the empty strength meter above the password field', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');

      const page = JSON.stringify(screen.toJSON());
      const fieldAt = page.indexOf('"aria-label":"Password"');
      expect(page.indexOf('Use at least 16 characters.')).toBeLessThan(fieldAt);
      expect(page.indexOf('"Strength"')).toBeLessThan(fieldAt);
    });
  });

  describe('with a password of 8 characters', () => {
    it('keeps the length rule as a hint while typing', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('password');

      expect(screen.getByText('Use at least 16 characters.')).toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    });

    it('shows the length rule as an error and sends no request when Create account is pressed', async () => {
      const authentication = new AuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'x'.repeat(8),
      });

      expect(screen.getByRole('alert')).toHaveTextContent('Use at least 16 characters.');
      expect(authentication.signUpRequests).toEqual([]);
    });

    it('turns the error back into a hint once the password has 16 characters', async () => {
      const clients = createAppClientsFake();

      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'x'.repeat(8),
      });
      await typePassword('x'.repeat(8));

      expect(screen.getByText('Use at least 16 characters.')).toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    });
  });

  describe('with a password of 129 characters', () => {
    it('names the maximum length as the hint', async () => {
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

      expect(await screen.findByText('Very weak')).toBeOnTheScreen();
      expect(screen.getByRole('img', { name: 'Strength: Very weak' })).toBeOnTheScreen();
    });

    it('shows Very strong for a password the estimator scores 4', async () => {
      const passwordStrength = new PasswordStrengthFake({ 'correct horse battery staple': 4 });
      const clients = createAppClientsFake({ passwordStrength });

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('correct horse battery staple');

      expect(await screen.findByText('Very strong')).toBeOnTheScreen();
    });

    it('shows the meter with no strength before a password is typed', async () => {
      const clients = createAppClientsFake();

      await openAuthenticationForm(clients, '/create-account');

      expect(screen.getByText('Strength')).toBeOnTheScreen();
    });

    it('shows the meter with no strength again after the password is cleared', async () => {
      const passwordStrength = new PasswordStrengthFake({ password: 0 });
      const clients = createAppClientsFake({ passwordStrength });

      await openAuthenticationForm(clients, '/create-account');
      await typePassword('password');
      expect(await screen.findByText('Very weak')).toBeOnTheScreen();
      await userEvent.setup().clear(screen.getByLabelText('Password'));

      expect(await screen.findByText('Strength')).toBeOnTheScreen();
      expect(screen.queryByText('Very weak')).toBeNull();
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
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByLabelText('Password')).toHaveProp('accessibilityHint', message);
      expect(screen.queryByText('The server could not complete the request.')).toBeNull();
    });
  });
});
