import { act, render, screen, userEvent } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { authenticationClient } from '../../src/authentication/authentication-client';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in';
import { SignInScreen } from '../../src/authentication/SignInScreen';

jest.mock('expo-router', () => ({ Link: () => null, useRouter: jest.fn() }));
jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { signIn: { email: jest.fn() } },
}));
jest.mock('../../src/authentication/remembered-sign-in', () => ({ save: jest.fn() }));

const signIn = jest.mocked(authenticationClient.signIn.email);
const replaceRoute = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useRouter, { shallow: true }).mockReturnValue({ replace: replaceRoute } as never);
});

async function tapSignIn(): Promise<void> {
  const user = userEvent.setup();
  const signInButton = screen.getByRole('button', { name: 'Sign in' });
  await user.press(signInButton);
}

async function submitSignIn(): Promise<void> {
  const user = userEvent.setup();
  await render(<SignInScreen />, { wrapper: AuthenticationSendingProvider });
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, 'ada@example.com');
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, 'a-long-test-password');
  await tapSignIn();
}

function waitForAnswer(): { answerRequest: () => Promise<void> } {
  const answer = { data: null, error: null };
  const answers: (() => void)[] = [];
  const request = new Promise(resolve => {
    answers.push(() => resolve(answer));
  });
  signIn.mockReturnValueOnce(request as never);
  return { answerRequest: async () => act(async () => answers.forEach(send => send())) };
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

  it('remembers the sign-in', async () => {
    signIn.mockResolvedValue({ data: null, error: null } as never);
    await submitSignIn();
    expect(rememberedSignIn.save).toHaveBeenCalled();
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

  it('does not remember the sign-in', async () => {
    const error = { message: 'Invalid email or password', status: 401, statusText: '' };
    signIn.mockResolvedValue({ data: null, error } as never);
    await submitSignIn();
    expect(rememberedSignIn.save).not.toHaveBeenCalled();
  });
});

describe('when the server does not answer', () => {
  it('shows that the server is unreachable', async () => {
    signIn.mockRejectedValue(new TypeError('Failed to fetch'));
    await submitSignIn();
    const message = await screen.findByText('The server cannot be reached');
    expect(message).toBeOnTheScreen();
  });

  it('clears the message on a retry', async () => {
    signIn.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await submitSignIn();
    await screen.findByText('The server cannot be reached');
    const { answerRequest } = waitForAnswer();
    await tapSignIn();
    const message = screen.queryByText('The server cannot be reached');
    expect(message).toBeNull();
    await answerRequest();
  });
});

describe('when the first request is still running', () => {
  it('ignores Enter in the password field', async () => {
    const { answerRequest } = waitForAnswer();
    await submitSignIn();
    const user = userEvent.setup();
    const passwordField = screen.getByLabelText('Password (required)');
    await user.type(passwordField, '', { submitEditing: true });
    expect(signIn).toHaveBeenCalledTimes(1);
    await answerRequest();
  });

  it('shows a busy and disabled button', async () => {
    const { answerRequest } = waitForAnswer();
    await submitSignIn();
    const busyButton = screen.getByRole('button', { name: 'Sign in', busy: true, disabled: true });
    expect(busyButton).toBeOnTheScreen();
    await answerRequest();
  });
});

describe('with empty fields', () => {
  it('shows the fields to fill in', async () => {
    await render(<SignInScreen />, { wrapper: AuthenticationSendingProvider });
    await tapSignIn();
    const message = screen.getByText('Fill in: Email, Password');
    expect(message).toBeOnTheScreen();
  });

  it('sends no request', async () => {
    await render(<SignInScreen />, { wrapper: AuthenticationSendingProvider });
    await tapSignIn();
    expect(signIn).not.toHaveBeenCalled();
  });
});
