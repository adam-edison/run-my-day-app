import { act, screen } from '@testing-library/react-native';

import { HeldAuthenticationFake } from '../../_fakes/authentication/held-authentication.fake';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { SignInReloadFake } from '../../_fakes/authentication/sign-in-reload.fake';
import { UnreachableAuthenticationFake } from '../../_fakes/authentication/unreachable-authentication.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { signOutFromAccountMenu } from '../../_fixtures/authentication/sign-out';

describe('signing out from the account menu', () => {
  describe('when the request is still running', () => {
    it('shows that sign-out is in progress', async () => {
      const authentication = new HeldAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await signOutFromAccountMenu(clients);

      expect(
        screen.getByRole('menuitem', { name: 'Signing out...', busy: true, disabled: true })
      ).toBeOnTheScreen();

      await act(async () => authentication.releaseAnswers());
    });
  });

  describe('when the server ends the session', () => {
    it('removes the remembered sign-in', async () => {
      const rememberedSignIn = new RememberedSignInFake(true);
      const clients = createAppClientsFake({ rememberedSignIn });

      await signOutFromAccountMenu(clients);

      const saved = rememberedSignIn.isSaved();
      expect(saved).toBe(false);
    });

    it('requests a reload at the sign-in screen', async () => {
      const signInReload = new SignInReloadFake();
      const clients = createAppClientsFake({ signInReload });

      await signOutFromAccountMenu(clients);

      expect(signInReload.reloadCount).toBe(1);
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      const authentication = new UnreachableAuthenticationFake();
      const clients = createAppClientsFake({ authentication });

      await signOutFromAccountMenu(clients);

      const message = await screen.findByText('The server cannot be reached.');
      expect(message).toBeOnTheScreen();
    });

    it('keeps the remembered sign-in', async () => {
      const authentication = new UnreachableAuthenticationFake();
      const rememberedSignIn = new RememberedSignInFake(true);
      const clients = createAppClientsFake({ authentication, rememberedSignIn });

      await signOutFromAccountMenu(clients);
      await screen.findByText('The server cannot be reached.');

      const saved = rememberedSignIn.isSaved();
      expect(saved).toBe(true);
    });

    it('does not request a sign-in reload', async () => {
      const authentication = new UnreachableAuthenticationFake();
      const signInReload = new SignInReloadFake();
      const clients = createAppClientsFake({ authentication, signInReload });

      await signOutFromAccountMenu(clients);
      await screen.findByText('The server cannot be reached.');

      expect(signInReload.reloadCount).toBe(0);
    });
  });
});
