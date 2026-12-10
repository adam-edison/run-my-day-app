import { screen } from '@testing-library/react-native';

import { authenticationClient } from '../../src/authentication/authentication.client';
import { reloadAtSignIn } from '../../src/authentication/reload-at-sign-in.client';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in.client';
import { holdAuthenticationAnswer } from '../_fixtures/authentication/authentication-answer';
import { tapSignOut } from '../_fixtures/authentication/sign-out-button';

jest.mock('../../src/authentication/authentication.client', () => ({
  authenticationClient: { signOut: jest.fn() },
}));
jest.mock('../../src/authentication/remembered-sign-in.client', () => ({ remove: jest.fn() }));
jest.mock('../../src/authentication/reload-at-sign-in.client', () => ({
  reloadAtSignIn: jest.fn(),
}));

const signOut = jest.mocked(authenticationClient.signOut);

beforeEach(() => {
  jest.resetAllMocks();
});

describe('SignOutButton', () => {
  describe('when the request is still running', () => {
    it('shows that sign-out is in progress', async () => {
      const answerRequest = holdAuthenticationAnswer(signOut);
      await tapSignOut();
      expect(
        screen.getByRole('button', { name: 'Signing out...', busy: true, disabled: true })
      ).toBeOnTheScreen();
      await answerRequest();
    });
  });

  describe('when the server ends the session', () => {
    it('removes the remembered sign-in', async () => {
      signOut.mockResolvedValue({ data: { success: true }, error: null } as never);
      await tapSignOut();
      expect(rememberedSignIn.remove).toHaveBeenCalled();
    });

    it('reloads the app at the sign-in screen', async () => {
      signOut.mockResolvedValue({ data: { success: true }, error: null } as never);
      await tapSignOut();
      expect(reloadAtSignIn).toHaveBeenCalled();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut();
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut();
      await screen.findByText('The server cannot be reached');
      expect(rememberedSignIn.remove).not.toHaveBeenCalled();
    });

    it('does not reload the app', async () => {
      signOut.mockRejectedValue(new TypeError('Failed to fetch'));
      await tapSignOut();
      await screen.findByText('The server cannot be reached');
      expect(reloadAtSignIn).not.toHaveBeenCalled();
    });
  });
});
