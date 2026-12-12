import { render, screen, userEvent } from '@testing-library/react-native';

import { SignOutButton } from '../../../src/authentication/components/SignOutButton.component';
import type { AppClients } from '../../../src/app.domain';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function tapSignOut(clients: AppClients): Promise<void> {
  const user = userEvent.setup();
  const wrapper = createAppClientsWrapper(clients);

  await render(<SignOutButton />, { wrapper });

  const signOutButton = screen.getByRole('menuitem', { name: 'Sign out' });
  await user.press(signOutButton);
}
