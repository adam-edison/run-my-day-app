import { screen, userEvent } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app.domain';
import { openAuthenticationForm } from './app-routes';
import type { NewAccount } from '@run-my-day/core/authentication';

export async function submitNewAccount(clients: AppClients, newAccount: NewAccount): Promise<void> {
  await openAuthenticationForm(clients, '/create-account');
  await fillAndSendAccount(newAccount);
}

export async function fillAndSendAccount(newAccount: NewAccount): Promise<void> {
  const user = userEvent.setup();

  const nameField = screen.getByLabelText('Name');
  await user.type(nameField, newAccount.name);

  const emailField = screen.getByLabelText('Email');
  await user.type(emailField, newAccount.email);

  const passwordField = screen.getByLabelText('Password');
  await user.type(passwordField, newAccount.password);

  await tapCreateAccount();
}

export async function typeInvitationCode(code: string): Promise<void> {
  const user = userEvent.setup();
  const codeField = await screen.findByLabelText('Invitation code');
  await user.clear(codeField);
  await user.type(codeField, code);
}

export async function typePassword(password: string): Promise<void> {
  const user = userEvent.setup();
  const passwordField = screen.getByLabelText('Password');
  await user.type(passwordField, password);
}

export async function tapCreateAccount(): Promise<void> {
  const user = userEvent.setup();
  const createButton = screen.getByRole('button', { name: 'Create account' });
  await user.press(createButton);
}
