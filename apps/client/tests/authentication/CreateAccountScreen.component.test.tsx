import { render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { authenticationClient } from '../../src/authentication/authentication.client';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider.component';
import { CreateAccountScreen } from '../../src/authentication/CreateAccountScreen.screen';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in.client';
import { holdAuthenticationAnswer } from '../_fixtures/authentication/authentication-answer';
import {
  submitNewAccount,
  tapCreateAccount,
} from '../_fixtures/authentication/create-account-form';

jest.mock('expo-router', () => ({ Link: () => null, useRouter: jest.fn() }));
jest.mock('../../src/authentication/authentication.client', () => ({
  authenticationClient: { signUp: { email: jest.fn() } },
}));
jest.mock('../../src/authentication/remembered-sign-in.client', () => ({ save: jest.fn() }));

const signUp = jest.mocked(authenticationClient.signUp.email);
const replaceRoute = jest.fn();

const newAccount = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useRouter, { shallow: true }).mockReturnValue({ replace: replaceRoute } as never);
});

describe('CreateAccountScreen', () => {
  describe('with empty fields', () => {
    it('shows the fields to fill in', async () => {
      await render(<CreateAccountScreen />, { wrapper: AuthenticationSendingProvider });
      await tapCreateAccount();
      const message = screen.getByText('Fill in: Name, Email, Password');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server creates the account', () => {
    it('sends the name, email, and password', async () => {
      signUp.mockResolvedValue({ data: null, error: null } as never);
      await submitNewAccount(newAccount);
      expect(signUp).toHaveBeenCalledWith(newAccount, { signal: expect.any(AbortSignal) });
    });

    it('opens the home screen', async () => {
      signUp.mockResolvedValue({ data: null, error: null } as never);
      await submitNewAccount(newAccount);
      expect(replaceRoute).toHaveBeenCalledWith('/');
    });

    it('remembers the sign-in', async () => {
      signUp.mockResolvedValue({ data: null, error: null } as never);
      await submitNewAccount(newAccount);
      expect(rememberedSignIn.save).toHaveBeenCalled();
    });
  });

  describe('when the request is still running', () => {
    it('shows that the account is being created', async () => {
      const answerRequest = holdAuthenticationAnswer(signUp);
      await submitNewAccount({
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
      const error = { message: 'User already exists.', status: 422, statusText: '' };
      signUp.mockResolvedValue({ data: null, error } as never);
      await submitNewAccount({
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
      const error = { message: 'User already exists.', status: 422, statusText: '' };
      signUp.mockResolvedValue({ data: null, error } as never);
      await submitNewAccount(newAccount);
      expect(rememberedSignIn.save).not.toHaveBeenCalled();
    });
  });

  describe('when the server does not answer', () => {
    it('explains that the account may exist', async () => {
      signUp.mockRejectedValue(new TypeError('Failed to fetch'));
      await submitNewAccount(newAccount);
      const message = await screen.findByText(
        'The server cannot be reached. Your account may already exist. Try again. If the email is already used, sign in instead.'
      );
      expect(message).toBeOnTheScreen();
    });
  });
});
