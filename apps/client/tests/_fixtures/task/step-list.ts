import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function addToSteps(user: User, choice: 'Step' | 'Step group'): Promise<void> {
  await user.press(screen.getByRole('button', { name: 'Add a step' }));
  await user.press(await screen.findByRole('menuitem', { name: choice }));
}

export async function openStep(user: User, name: string): Promise<void> {
  await user.press(await screen.findByRole('button', { name: `Settings of ${name}` }));
}
