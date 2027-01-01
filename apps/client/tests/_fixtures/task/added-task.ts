import { screen, type userEvent, within } from '@testing-library/react-native';

import { closeSheet, openFilters } from '../task-view/view-tools';
import { openAddWindow } from './add-window';

type User = ReturnType<typeof userEvent.setup>;

export async function addTask(user: User, title: string): Promise<void> {
  await user.type(await openAddWindow(user), title, { submitEditing: true });
  await screen.findByText(`Added "${title}".`);
  await user.press(screen.getByRole('button', { name: 'Close' }));
}

export async function filterByTitle(user: User, text: string): Promise<void> {
  const filters = await openFilters(user);
  await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
  await user.type(within(filters).getByLabelText('Value'), text);
  await closeSheet(user);
}
