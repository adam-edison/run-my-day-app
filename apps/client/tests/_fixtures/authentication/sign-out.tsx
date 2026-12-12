import { render, screen, userEvent } from '@testing-library/react-native';

import type { AppClients } from '../../../src/app.domain';
import { AccountMenu } from '../../../src/navigation/components/AccountMenu.component';
import { createAppClientsWrapper } from '../app-clients-provider';

export async function signOutFromAccountMenu(clients: AppClients): Promise<void> {
  const user = userEvent.setup();
  const wrapper = createAppClientsWrapper(clients);

  await render(<AccountMenu />, { wrapper });
  await user.press(screen.getByRole('button', { name: 'Account' }));
  await user.press(screen.getByRole('menuitem', { name: 'Sign out' }));
}
