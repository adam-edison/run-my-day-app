import { screen, userEvent } from '@testing-library/react-native';

import type { SignInCredentials } from '../../../src/authentication/authentication.domain';
import type { AppClients } from '../../../src/app-clients.domain';
import { openAuthenticationForm } from './app-routes';

export async function tapSignIn(): Promise<void> {
  const user = userEvent.setup();
  const signInButton = screen.getByRole('button', { name: 'Sign in' });
  await user.press(signInButton);
}

export async function submitSignIn(
  clients: AppClients,
  credentials: SignInCredentials
): Promise<void> {
  const user = userEvent.setup();
  await openAuthenticationForm(clients, '/sign-in');
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, credentials.email);
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, credentials.password);
  await tapSignIn();
}
