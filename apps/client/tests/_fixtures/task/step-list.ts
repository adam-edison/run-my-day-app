import { screen, type userEvent, within } from '@testing-library/react-native';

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
  const window = within(screen.getByLabelText(isGroup ? 'Add a step group' : 'Add a step'));
  await user.press(window.getByRole('button', { name: isGroup ? 'Add step group' : 'Add step' }));
  await user.press(window.getByRole('button', { name: 'Close' }));
}

export async function openStep(user: User, name: string): Promise<void> {
  await user.press(await screen.findByRole('button', { name: `Settings of ${name}` }));
}

export async function closeStep(user: User): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'Back to the task' }));
}

export async function renameItem(user: User, from: string, to: string): Promise<void> {
  await openStep(user, from);
  const name = await screen.findByDisplayValue(from);
  await user.clear(name);
  await user.type(name, to);
  await closeStep(user);
}

export async function setLoops(user: User, name: string, digits: string): Promise<void> {
  await openStep(user, name);
  await user.press(await screen.findByRole('button', { name: /^Loops, / }));
  for (const digit of digits) {
    await user.press(screen.getByRole('button', { name: digit }));
  }
  await user.press(screen.getByRole('button', { name: 'OK' }));
  await closeStep(user);
}

export async function selectRows(user: User, names: string[]): Promise<void> {
  for (const name of names) {
    await user.press(screen.getByRole('checkbox', { name: `Select ${name}` }));
  }
}

export function readRowTitles(): string[] {
  const titles = screen.getAllByLabelText(/^(Step \d+|Group name)$/);
  return titles.map(title => String(title.props.children));
}
