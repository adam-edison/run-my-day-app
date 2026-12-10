import { render, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationSendingProvider } from '../../../src/authentication/AuthenticationSendingProvider.component';
import { SignOutButton } from '../../../src/authentication/SignOutButton.component';

export async function tapSignOut(): Promise<void> {
  const user = userEvent.setup();
  await render(<SignOutButton />, { wrapper: AuthenticationSendingProvider });
  const signOutButton = screen.getByRole('button', { name: 'Sign out' });
  await user.press(signOutButton);
}
