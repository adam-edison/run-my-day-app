import { screen } from '@testing-library/react-native';

import type { AppClients } from '../../src/app.domain';
import { openTasks } from './task/task-routes';

export async function reloadAt(clients: AppClients, address: string): Promise<void> {
  await screen.unmount();
  await openTasks(clients, address);
}
