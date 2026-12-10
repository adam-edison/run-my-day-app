import { render, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationSendingProvider } from '../../../src/authentication/AuthenticationSendingProvider.component';
import { SignInScreen } from '../../../src/authentication/SignInScreen.screen';

export async function tapSignIn(): Promise<void> {
  const user = userEvent.setup();
  const signInButton = screen.getByRole('button', { name: 'Sign in' });
  await user.press(signInButton);
}

export async function submitSignIn(): Promise<void> {
  const user = userEvent.setup();
  await render(<SignInScreen />, { wrapper: AuthenticationSendingProvider });
  const emailField = screen.getByLabelText('Email (required)');
  await user.type(emailField, 'ada@example.com');
  const passwordField = screen.getByLabelText('Password (required)');
  await user.type(passwordField, 'a-long-test-password');
  await tapSignIn();
}
