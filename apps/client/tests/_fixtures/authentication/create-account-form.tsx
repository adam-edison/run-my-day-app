import { screen, userEvent } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app-clients.domain';
import { openAuthenticationForm } from './app-routes';
import type { NewAccount } from '../../../src/authentication/authentication.domain';

export async function submitNewAccount(clients: AppClients, newAccount: NewAccount): Promise<void> {
  const user = userEvent.setup();
  await openAuthenticationForm(clients, '/create-account');
  const nameField = screen.getByLabelText('Name (required)');
  await user.type(nameField, newAccount.name);
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, newAccount.email);
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, newAccount.password);
  await tapCreateAccount();
}

export async function tapCreateAccount(): Promise<void> {
  const user = userEvent.setup();
  const createButton = screen.getByRole('button', { name: 'Create account' });
  await user.press(createButton);
}
