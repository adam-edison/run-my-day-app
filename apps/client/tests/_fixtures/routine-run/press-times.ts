import { fireEvent, screen } from '@testing-library/react-native';

import { getCurrentStep } from './timed-run';

export async function pressAt(
  name: string,
  timestamp: number,
  role: 'button' | 'menuitem' = 'button'
): Promise<void> {
  const button = await screen.findByRole(role, { name });
  await fireEvent.press(button, { nativeEvent: { timestamp }, timeStamp: 0 });
}

export async function pressInBrowserAt(name: string, timeStamp: number): Promise<void> {
  const button = screen.getByRole('button', { name });
  await fireEvent.press(button, { nativeEvent: { timestamp: undefined }, timeStamp });
}

export async function pressWithKeyboardAt(name: string, timeStamp: number): Promise<void> {
  await fireEvent.press(await screen.findByRole('menuitem', { name }), { timeStamp });
}

export async function touchAndHandleLate(
  name: string,
  { touchedAt, handledAt }: { touchedAt: number; handledAt: number }
): Promise<void> {
  const button = screen.getByRole('button', { name });
  await fireEvent(button, 'pressIn', { nativeEvent: { timestamp: touchedAt }, timeStamp: 0 });
  await fireEvent.press(button, { nativeEvent: { timestamp: handledAt }, timeStamp: 0 });
}

export function readCurrentStep(): string | undefined {
  const names = ['Step 1', 'Step 2', 'Step 3'];
  return names.find(name => getCurrentStep().queryByRole('heading', { name }) !== null);
}
