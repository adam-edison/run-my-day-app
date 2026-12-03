import { render, screen, userEvent } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { authenticationClient } from '../../src/authentication/authentication-client';
import { SignInScreen } from '../../src/authentication/SignInScreen';

jest.mock('expo-router', () => ({ Link: () => null, useRouter: jest.fn() }));
jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { signIn: { email: jest.fn() } },
}));

const signIn = jest.mocked(authenticationClient.signIn.email);
const replaceRoute = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter, { shallow: true }).mockReturnValue({ replace: replaceRoute } as never);
});

async function submitSignIn(): Promise<void> {
  const user = userEvent.setup();
  await render(<SignInScreen />);
  const emailField = screen.getByLabelText('Email');
  await user.type(emailField, 'ada@example.com');
  const passwordField = screen.getByLabelText('Password');
  await user.type(passwordField, 'a-long-test-password');
  const signInButton = screen.getByRole('button', { name: 'Sign in' });
  await user.press(signInButton);
}

describe('when the server accepts the sign-in', () => {
  it('sends the email and password', async () => {
    signIn.mockResolvedValue({ data: null, error: null } as never);
    await submitSignIn();
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    expect(signIn).toHaveBeenCalledWith(credentials);
  });

  it('opens the home screen', async () => {
    signIn.mockResolvedValue({ data: null, error: null } as never);
    await submitSignIn();
    expect(replaceRoute).toHaveBeenCalledWith('/');
  });
});

describe('when the server refuses the sign-in', () => {
  it('shows the message of the server', async () => {
    const error = { message: 'Invalid email or password', status: 401, statusText: '' };
    signIn.mockResolvedValue({ data: null, error } as never);
    await submitSignIn();
    const message = await screen.findByText('Invalid email or password');
    expect(message).toBeOnTheScreen();
  });

  it('stays on the sign-in screen', async () => {
    const error = { message: 'Invalid email or password', status: 401, statusText: '' };
    signIn.mockResolvedValue({ data: null, error } as never);
    await submitSignIn();
    expect(replaceRoute).not.toHaveBeenCalled();
  });
});

describe('when the server does not answer', () => {
  it('shows that the server is unreachable', async () => {
    signIn.mockRejectedValue(new TypeError('Failed to fetch'));
    await submitSignIn();
    const message = await screen.findByText('The server cannot be reached');
    expect(message).toBeOnTheScreen();
  });
});
