import { act, screen, userEvent } from '@testing-library/react-native';

import { createAppClientsFake } from '../_fixtures/app-clients.fake';
import { openAuthenticationForm } from '../_fixtures/authentication/app-routes';
import { holdAuthenticationAnswer } from '../_fixtures/authentication/authentication-answer';
import { submitSignIn, tapSignIn } from '../_fixtures/authentication/sign-in-form';

const clients = createAppClientsFake();
const { signIn } = clients.authentication;

beforeEach(() => {
  jest.resetAllMocks();
});

describe('SignInScreen', () => {
  describe('when the server accepts the sign-in', () => {
    it('sends the email and password', async () => {
      signIn.mockResolvedValue({ error: null });
      await submitSignIn(clients);
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
      expect(signIn).toHaveBeenCalledWith(credentials, expect.any(AbortSignal));
    });

    it('opens the home screen', async () => {
      signIn.mockResolvedValue({ error: null });
      await submitSignIn(clients);
      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('remembers the sign-in', async () => {
      signIn.mockResolvedValue({ error: null });
      await submitSignIn(clients);
      expect(clients.rememberedSignIn.save).toHaveBeenCalled();
    });
  });

  describe('when the server refuses the sign-in', () => {
    it('shows the message of the server', async () => {
      const error = { message: 'Invalid email or password', status: 401, statusText: '' };
      signIn.mockResolvedValue({ error });
      await submitSignIn(clients);
      const message = await screen.findByText('Invalid email or password');
      expect(message).toBeOnTheScreen();
    });

    it('stays on the sign-in screen', async () => {
      const error = { message: 'Invalid email or password', status: 401, statusText: '' };
      signIn.mockResolvedValue({ error });
      await submitSignIn(clients);
      expect(screen.getByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    });

    it('does not remember the sign-in', async () => {
      const error = { message: 'Invalid email or password', status: 401, statusText: '' };
      signIn.mockResolvedValue({ error });
      await submitSignIn(clients);
      expect(clients.rememberedSignIn.save).not.toHaveBeenCalled();
    });

    it('keeps the email and password after a rejected sign-in', async () => {
      const error = { message: 'Invalid email or password', status: 401, statusText: '' };
      signIn.mockResolvedValueOnce({ error });
      await submitSignIn(clients);
      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
      expect(screen.getByLabelText('Email (required)')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password (required)')).toHaveDisplayValue(
        'a-long-test-password'
      );
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      signIn.mockRejectedValue(new TypeError('Failed to fetch'));
      await submitSignIn(clients);
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('clears the message on a retry', async () => {
      signIn.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      await submitSignIn(clients);
      await screen.findByText('The server cannot be reached');
      const answerRequest = holdAuthenticationAnswer(signIn);
      await tapSignIn();
      const message = screen.queryByText('The server cannot be reached');
      expect(message).toBeNull();
      await answerRequest();
    });

    it('shows the error and enables retry after ten seconds', async () => {
      jest.useFakeTimers();
      try {
        signIn.mockImplementationOnce(
          (_credentials, signal) =>
            new Promise((_resolve, reject) => {
              signal.addEventListener(
                'abort',
                () => {
                  reject(new DOMException('Sign-in timed out', 'AbortError'));
                },
                { once: true }
              );
            })
        );
        await submitSignIn(clients);
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        expect(screen.getByRole('alert')).toHaveTextContent('The server cannot be reached');
        expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
        expect(screen.getByLabelText('Email (required)')).toHaveDisplayValue('ada@example.com');
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('when the first request is still running', () => {
    it('ignores Enter in the password field', async () => {
      const answerRequest = holdAuthenticationAnswer(signIn);
      await submitSignIn(clients);
      const user = userEvent.setup();
      const passwordField = screen.getByLabelText('Password (required)');
      await user.type(passwordField, '', { submitEditing: true });
      expect(signIn).toHaveBeenCalledTimes(1);
      await answerRequest();
    });

    it('shows a busy and disabled button', async () => {
      const answerRequest = holdAuthenticationAnswer(signIn);
      await submitSignIn(clients);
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
      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();
      const message = screen.getByText('Fill in: Email, Password');
      expect(message).toBeOnTheScreen();
    });

    it('sends no request', async () => {
      await openAuthenticationForm(clients, '/sign-in');
      await tapSignIn();
      expect(signIn).not.toHaveBeenCalled();
    });
  });
});
