import { screen } from '@testing-library/react-native';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../../_fixtures/authentication/app-routes';
import { holdAuthenticationAnswer } from '../../_fixtures/authentication/authentication-answer';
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
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      signUp.mockResolvedValue({ error: null });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      expect(signUp).toHaveBeenCalledWith({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
    });

    it('opens the home screen', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      signUp.mockResolvedValue({ error: null });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      signUp.mockResolvedValue({ error: null });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      expect(clients.rememberedSignIn.save).toHaveBeenCalled();
    });
  });

  describe('when the request is still running', () => {
    it('shows that the account is being created', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      const answerRequest = holdAuthenticationAnswer(signUp, { error: null });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      expect(
        screen.getByRole('button', { name: 'Creating your account...', busy: true, disabled: true })
      ).toBeOnTheScreen();
      await answerRequest();
    });
  });

  describe('when the server refuses the account', () => {
    it('shows the server message and keeps the form fields', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      const error = { message: 'User already exists.', status: 422, statusText: '' };
      signUp.mockResolvedValue({ error });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      const message = await screen.findByText('User already exists.');
      expect(message).toBeOnTheScreen();
      expect(screen.getByLabelText('Name (required)')).toHaveDisplayValue('Ada');
      expect(screen.getByLabelText('Email (required)')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password (required)')).toHaveDisplayValue(
        'a-long-test-password'
      );
    });

    it('does not remember the sign-in', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      const error = { message: 'User already exists.', status: 422, statusText: '' };
      signUp.mockResolvedValue({ error });
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      expect(clients.rememberedSignIn.save).not.toHaveBeenCalled();
    });
  });

  describe('when the server does not answer', () => {
    it('explains that the account may exist', async () => {
      const clients = createAppClientsFake();
      const { signUp } = clients.authentication;
      signUp.mockRejectedValue(new ServerRequestError(new TypeError('Failed to fetch')));
      await submitNewAccount(clients, {
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      const message = await screen.findByText(
        'The server cannot be reached. Your account may already exist. Try again. If the email is already used, sign in instead.'
      );
      expect(message).toBeOnTheScreen();
    });
  });
});
