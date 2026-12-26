import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function openListedTask(user: User, title: string): Promise<void> {
  await user.press(screen.getByRole('link', { name: title }));
  await screen.findByRole('button', { name: /^Status, / });
}

export async function goBackToTasks(user: User): Promise<void> {
  await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
  await screen.findByRole('button', { name: /^View, / });
}

export async function changeOpenTaskStatus(user: User, from: string, to: string): Promise<void> {
  await user.press(screen.getByRole('button', { name: `Status, ${from}` }));
  await user.press(screen.getByRole('menuitem', { name: to }));
  await screen.findByRole('button', { name: `Status, ${to}` });
}
