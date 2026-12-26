import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function addToSteps(
  user: User,
  kind: 'Step' | 'Step group',
  name: string
): Promise<void> {
  await user.press(screen.getByRole('button', { name: 'Add' }));
  await user.press(await screen.findByRole('tab', { name: kind }));
  await fillNewStep(user, kind, name);
}

export async function fillNewStep(
  user: User,
  kind: 'Step' | 'Step group',
  name: string
): Promise<void> {
  const isGroup = kind === 'Step group';
  const field = await screen.findByPlaceholderText(isGroup ? 'Name a step group' : 'Name a step');
  await user.type(field, name);
  await user.press(screen.getByRole('button', { name: isGroup ? 'Add step group' : 'Add step' }));
}

export async function openStep(user: User, name: string): Promise<void> {
  await user.press(await screen.findByRole('button', { name: `Settings of ${name}` }));
}

export async function closeStep(user: User): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'Back to the task' }));
}
