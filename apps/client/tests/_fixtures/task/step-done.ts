import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function checkOffStep(user: User, name: string, digits: string): Promise<void> {
  await user.press(await screen.findByRole('checkbox', { name: `Mark ${name} done` }));
  for (const digit of digits) {
    await user.press(screen.getByRole('button', { name: digit }));
  }
  await user.press(screen.getByRole('button', { name: 'Mark done' }));
}

export async function completeOpenTask(user: User): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
  await user.press(screen.getByRole('menuitem', { name: 'Done' }));
  await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
}
