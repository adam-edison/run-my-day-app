import { render, screen, userEvent } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { authenticationClient } from '../../src/authentication/authentication-client';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider';
import { CreateAccountScreen } from '../../src/authentication/CreateAccountScreen';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in';

jest.mock('expo-router', () => ({ Link: () => null, useRouter: jest.fn() }));
jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { signUp: { email: jest.fn() } },
}));
jest.mock('../../src/authentication/remembered-sign-in', () => ({ save: jest.fn() }));

const signUp = jest.mocked(authenticationClient.signUp.email);
const replaceRoute = jest.fn();

const newAccount = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter, { shallow: true }).mockReturnValue({ replace: replaceRoute } as never);
});

async function submitNewAccount(): Promise<void> {
  const user = userEvent.setup();
  await render(<CreateAccountScreen />, { wrapper: AuthenticationSendingProvider });
  const nameField = screen.getByLabelText('Name (required)');
  await user.type(nameField, newAccount.name);
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, newAccount.email);
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, newAccount.password);
  await tapCreateAccount();
}

async function tapCreateAccount(): Promise<void> {
  const user = userEvent.setup();
  const createButton = screen.getByRole('button', { name: 'Create account' });
  await user.press(createButton);
}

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
    await submitNewAccount();
    expect(signUp).toHaveBeenCalledWith(newAccount);
  });

  it('opens the home screen', async () => {
    signUp.mockResolvedValue({ data: null, error: null } as never);
    await submitNewAccount();
    expect(replaceRoute).toHaveBeenCalledWith('/');
  });

  it('remembers the sign-in', async () => {
    signUp.mockResolvedValue({ data: null, error: null } as never);
    await submitNewAccount();
    expect(rememberedSignIn.save).toHaveBeenCalled();
  });
});

describe('when the server refuses the account', () => {
  it('shows the message of the server', async () => {
    const error = { message: 'User already exists.', status: 422, statusText: '' };
    signUp.mockResolvedValue({ data: null, error } as never);
    await submitNewAccount();
    const message = await screen.findByText('User already exists.');
    expect(message).toBeOnTheScreen();
  });

  it('does not remember the sign-in', async () => {
    const error = { message: 'User already exists.', status: 422, statusText: '' };
    signUp.mockResolvedValue({ data: null, error } as never);
    await submitNewAccount();
    expect(rememberedSignIn.save).not.toHaveBeenCalled();
  });
});

describe('when the server does not answer', () => {
  it('explains that the account may exist', async () => {
    signUp.mockRejectedValue(new TypeError('Failed to fetch'));
    await submitNewAccount();
    const message = await screen.findByText(
      'The server cannot be reached. Your account may already exist. Try again. If the email is already used, sign in instead.'
    );
    expect(message).toBeOnTheScreen();
  });
});
