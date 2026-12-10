import { render, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationSendingProvider } from '../../../src/authentication/AuthenticationSendingProvider.component';
import { CreateAccountScreen } from '../../../src/authentication/CreateAccountScreen.screen';
import type { NewAccount } from './authentication.domain';

export async function submitNewAccount(newAccount: NewAccount): Promise<void> {
  const user = userEvent.setup();
  await render(<CreateAccountScreen />, { wrapper: AuthenticationSendingProvider });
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
