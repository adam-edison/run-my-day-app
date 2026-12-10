import { render, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationSendingProvider } from '../../../src/authentication/components/AuthenticationSendingProvider.component';
import { SignOutButton } from '../../../src/authentication/components/SignOutButton.component';
import type { AppClients } from '../../../src/app-clients.domain';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function tapSignOut(clients: AppClients): Promise<void> {
  const user = userEvent.setup();
  await render(
    <AuthenticationSendingProvider>
      <SignOutButton />
    </AuthenticationSendingProvider>,
    { wrapper: createAppClientsWrapper(clients) }
  );
  const signOutButton = screen.getByRole('button', { name: 'Sign out' });
  await user.press(signOutButton);
}
