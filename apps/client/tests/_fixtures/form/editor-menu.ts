import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function chooseInEditorMenu(user: User, name: string): Promise<void> {
  await openEditorMenu(user);
  await user.press(await screen.findByRole('menuitem', { name }));
}

export async function openEditorMenu(user: User): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'More' }));
}
