import { screen } from '@testing-library/react-native';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { holdAuthenticationAnswer } from '../../_fixtures/authentication/authentication-answer';
import { tapSignOut } from '../../_fixtures/authentication/sign-out-button';

describe('SignOutButton', () => {
  describe('when the request is still running', () => {
    it('shows that sign-out is in progress', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      const answerRequest = holdAuthenticationAnswer(signOut, { error: null });
      await tapSignOut(clients);
      expect(
        screen.getByRole('button', { name: 'Signing out...', busy: true, disabled: true })
      ).toBeOnTheScreen();
      await answerRequest();
    });
  });

  describe('when the server ends the session', () => {
    it('removes the remembered sign-in', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      signOut.mockResolvedValue({ error: null });
      await tapSignOut(clients);
      expect(clients.rememberedSignIn.remove).toHaveBeenCalled();
    });

    it('requests a reload at the sign-in screen', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      signOut.mockResolvedValue({ error: null });
      await tapSignOut(clients);
      expect(clients.signInReload.reloadSignIn).toHaveBeenCalled();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      signOut.mockRejectedValue(new ServerRequestError(new TypeError('Failed to fetch')));
      await tapSignOut(clients);
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      signOut.mockRejectedValue(new ServerRequestError(new TypeError('Failed to fetch')));
      await tapSignOut(clients);
      await screen.findByText('The server cannot be reached');
      expect(clients.rememberedSignIn.remove).not.toHaveBeenCalled();
    });

    it('does not request a sign-in reload', async () => {
      const clients = createAppClientsFake();
      const { signOut } = clients.authentication;
      signOut.mockRejectedValue(new ServerRequestError(new TypeError('Failed to fetch')));
      await tapSignOut(clients);
      await screen.findByText('The server cannot be reached');
      expect(clients.signInReload.reloadSignIn).not.toHaveBeenCalled();
    });
  });
});
