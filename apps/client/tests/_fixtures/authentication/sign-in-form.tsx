import { screen, userEvent } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app-clients.domain';
import { openAuthenticationForm } from './app-routes';

export async function tapSignIn(): Promise<void> {
  const user = userEvent.setup();
  const signInButton = screen.getByRole('button', { name: 'Sign in' });
  await user.press(signInButton);
}

export async function submitSignIn(clients: AppClients): Promise<void> {
  const user = userEvent.setup();
  await openAuthenticationForm(clients, '/sign-in');
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, 'ada@example.com');
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, 'a-long-test-password');
  await tapSignIn();
}
