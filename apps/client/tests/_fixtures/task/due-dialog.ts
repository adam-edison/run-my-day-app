import { screen, within, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export function getDueDialog() {
  return within(screen.getByLabelText('Choose the due date'));
}

export async function openDueDialog(user: User) {
  await user.press(await screen.findByRole('button', { name: /^Due, / }));
  return getDueDialog();
}

export async function setDueDate(user: User): Promise<void> {
  await user.press(getDueDialog().getByRole('button', { name: 'Set date' }));
}

export async function replaceText(user: User, label: string, text: string): Promise<void> {
  await user.clear(getDueDialog().getByLabelText(label));
  await user.type(getDueDialog().getByLabelText(label), text);
}

export async function chooseInDueDialog(user: User, box: string, choice: string): Promise<void> {
  await user.press(getDueDialog().getByRole('button', { name: box }));
  await user.press(screen.getByRole('menuitem', { name: choice }));
}

export async function chooseRepeatCount(user: User, box: string, count: string): Promise<void> {
  await chooseInDueDialog(user, box, 'End by a repeat count');
  await user.clear(screen.getByPlaceholderText('Type a number'));
  await user.type(screen.getByPlaceholderText('Type a number'), count);
  await user.press(screen.getByRole('button', { name: 'Set' }));
}

export async function completeRepeatingTask(user: User, nextDue: string): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
  await user.press(screen.getByRole('menuitem', { name: 'Done' }));
  await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
  await screen.findByRole('button', { name: nextDue });
}
