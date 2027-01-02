import { screen, userEvent } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { InvitationAuthenticationFake } from '../../_fakes/authentication/invitation-authentication.fake';
import { SignUpRulesApiFake } from '../../_fakes/authentication/sign-up-rules-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  openAuthenticationForm,
  openProtectedApp,
} from '../../_fixtures/authentication/app-routes';
import {
  fillAndSendAccount,
  tapCreateAccount,
  typeInvitationCode,
} from '../../_fixtures/authentication/create-account-form';

describe('CreateAccountScreen invitation code', () => {
  describe('when the server needs a code', () => {
    it('shows the code from the link, and sends it with the account', async () => {
      const authentication = new AuthenticationFake();
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=ABC123');
      expect(await screen.findByLabelText('Invitation code')).toHaveDisplayValue('ABC123');
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(authentication.signUpRequests.map(({ account }) => account)).toEqual([
        {
          name: 'Ada',
          email: 'ada@example.com',
          password: 'a-long-test-password',
          invitationCode: 'ABC123',
        },
      ]);
    });

    it('asks for the code when the field is empty, and sends nothing', async () => {
      const authentication = new AuthenticationFake();
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account');
      expect(await screen.findByLabelText('Invitation code')).toHaveDisplayValue('');
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(screen.getByText('Fill in: Invitation code')).toBeOnTheScreen();
      expect(authentication.signUpRequests).toEqual([]);
    });

    it('asks for the code when the field has only a space, and sends nothing', async () => {
      const authentication = new AuthenticationFake();
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account');
      await typeInvitationCode(' ');
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      expect(screen.getByText('Fill in: Invitation code')).toBeOnTheScreen();
      expect(authentication.signUpRequests).toEqual([]);
    });

    it('sends the form with Enter in the field', async () => {
      const authentication = new InvitationAuthenticationFake('NEW-1');
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });
      const user = userEvent.setup();

      await openAuthenticationForm(clients, '/create-account');
      await user.type(screen.getByLabelText('Name'), 'Ada');
      await user.type(screen.getByLabelText('Email'), 'ada@example.com');
      await user.type(screen.getByLabelText('Password'), 'a-long-test-password');
      const codeField = await screen.findByLabelText('Invitation code');
      await user.type(codeField, 'NEW-1', { submitEditing: true });

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });

    it('leaves the field empty when the link has two codes', async () => {
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=ABC123&code=OLD-1');

      expect(await screen.findByLabelText('Invitation code')).toHaveDisplayValue('');
    });

    it('keeps the code on the way to "Sign in" and back', async () => {
      const user = userEvent.setup();
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=ABC123');
      await user.press(screen.getByRole('link', { name: 'Sign in' }));
      await user.press(await screen.findByRole('link', { name: 'Create an account' }));

      expect(await screen.findByLabelText('Invitation code')).toHaveDisplayValue('ABC123');
    });
  });

  describe('when the server refuses the code', () => {
    it('shows what to do, and keeps every field', async () => {
      const authentication = new InvitationAuthenticationFake('NEW-1');
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=OLD-1');
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      const message = await screen.findByText(
        'This invitation code does not work. Ask the person who invited you for a new one.'
      );
      expect(message).toBeOnTheScreen();
      expect(screen.getByLabelText('Name')).toHaveDisplayValue('Ada');
      expect(screen.getByLabelText('Email')).toHaveDisplayValue('ada@example.com');
      expect(screen.getByLabelText('Password')).toHaveDisplayValue('a-long-test-password');
      expect(screen.getByLabelText('Invitation code')).toHaveDisplayValue('OLD-1');
    });

    it('opens the app after you correct the code', async () => {
      const authentication = new InvitationAuthenticationFake('NEW-1');
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: true });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=OLD-1');
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });
      await typeInvitationCode('NEW-1');
      await tapCreateAccount();

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });
  });

  describe('when the page does not know that the server needs a code', () => {
    it('shows the field and the message after the server refuses the account', async () => {
      const authentication = new InvitationAuthenticationFake('NEW-1');
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: false });
      const clients = createAppClientsFake({ authentication, signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account');
      expect(screen.queryByLabelText('Invitation code')).not.toBeOnTheScreen();
      await fillAndSendAccount({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'a-long-test-password',
      });

      const message = await screen.findByText(
        'This invitation code does not work. Ask the person who invited you for a new one.'
      );
      expect(message).toBeOnTheScreen();
      expect(screen.getByLabelText('Invitation code')).toHaveDisplayValue('');
    });
  });

  describe('when the server needs no code', () => {
    it('shows no field, also with a code in the link', async () => {
      const signUpRulesApi = new SignUpRulesApiFake({ needsInvitationCode: false });
      const clients = createAppClientsFake({ signUpRulesApi });

      await openAuthenticationForm(clients, '/create-account?code=ABC123');

      expect(screen.getByLabelText('Password')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Invitation code')).not.toBeOnTheScreen();
    });
  });

  describe('when you are signed in', () => {
    it('opens the app instead of the page of the link', async () => {
      const clients = createAppClientsFake();
      clients.rememberedSignIn.save();

      await openProtectedApp(clients, '/create-account?code=ABC123');

      expect(await screen.findByText('Home screen')).toBeOnTheScreen();
    });
  });
});
