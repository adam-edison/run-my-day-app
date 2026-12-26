import { fireEvent, screen, type userEvent } from '@testing-library/react-native';

export async function openAddWindow(user: ReturnType<typeof userEvent.setup>) {
  await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
  return screen.findByLabelText('Task title');
}

export async function goBackFromAddWindow(): Promise<void> {
  await fireEvent(screen.getByLabelText('Capture a task'), 'requestClose');
}
