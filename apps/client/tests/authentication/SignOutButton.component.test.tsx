import { screen } from '@testing-library/react-native';

import { createAppClientsFake } from '../_fixtures/app-clients.fake';
import { holdAuthenticationAnswer } from '../_fixtures/authentication/authentication-answer';
import { tapSignOut } from '../_fixtures/authentication/sign-out-button';

const clients = createAppClientsFake();
const { signOut } = clients.authentication;

beforeEach(() => {
  jest.resetAllMocks();
});

describe('SignOutButton', () => {
  describe('when the request is still running', () => {
    it('shows that sign-out is in progress', async () => {
      const answerRequest = holdAuthenticationAnswer(signOut);
      await tapSignOut(clients);
      expect(
        screen.getByRole('button', { name: 'Signing out...', busy: true, disabled: true })
      ).toBeOnTheScreen();
      await answerRequest();
    });
  });

  describe('when the server ends the session', () => {
    it('removes the remembered sign-in', async () => {
      signOut.mockResolvedValue({ error: null });
      await tapSignOut(clients);
      expect(clients.rememberedSignIn.remove).toHaveBeenCalled();
    });

    it('reloads the app at the sign-in screen', async () => {
      signOut.mockResolvedValue({ error: null });
      await tapSignOut(clients);
      expect(clients.signInReload.reloadAtSignIn).toHaveBeenCalled();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut(clients);
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut(clients);
      await screen.findByText('The server cannot be reached');
      expect(clients.rememberedSignIn.remove).not.toHaveBeenCalled();
    });

    it('does not reload the app', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut(clients);
      await screen.findByText('The server cannot be reached');
      expect(clients.signInReload.reloadAtSignIn).not.toHaveBeenCalled();
    });
  });
});
