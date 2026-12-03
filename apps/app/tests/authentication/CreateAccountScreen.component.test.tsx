import { render, screen, userEvent } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { authenticationClient } from '../../src/authentication/authentication-client';
import { CreateAccountScreen } from '../../src/authentication/CreateAccountScreen';

jest.mock('expo-router', () => ({ Link: () => null, useRouter: jest.fn() }));
jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { signUp: { email: jest.fn() } },
}));

const signUp = jest.mocked(authenticationClient.signUp.email);
const replaceRoute = jest.fn();

const newAccount = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter, { shallow: true }).mockReturnValue({ replace: replaceRoute } as never);
});

async function submitNewAccount(): Promise<void> {
  const user = userEvent.setup();
  await render(<CreateAccountScreen />);
  const nameField = screen.getByLabelText('Name');
  await user.type(nameField, newAccount.name);
  const emailField = screen.getByLabelText('Email');
  await user.type(emailField, newAccount.email);
  const passwordField = screen.getByLabelText('Password');
  await user.type(passwordField, newAccount.password);
  const createButton = screen.getByRole('button', { name: 'Create account' });
  await user.press(createButton);
}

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
});

describe('when the server refuses the account', () => {
  it('shows the message of the server', async () => {
    const error = { message: 'User already exists.', status: 422, statusText: '' };
    signUp.mockResolvedValue({ data: null, error } as never);
    await submitNewAccount();
    const message = await screen.findByText('User already exists.');
    expect(message).toBeOnTheScreen();
  });
});

describe('when the server does not answer', () => {
  it('shows that the server is unreachable', async () => {
    signUp.mockRejectedValue(new TypeError('Failed to fetch'));
    await submitNewAccount();
    const message = await screen.findByText('The server cannot be reached');
    expect(message).toBeOnTheScreen();
  });
});
