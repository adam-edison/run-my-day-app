import { screen, type userEvent, within } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function stopRun(user: User, routineName: string): Promise<void> {
  await user.press(await screen.findByRole('button', { name: 'Pause' }));
  await user.press(screen.getByRole('button', { name: 'Stop' }));
  const dialog = await screen.findByLabelText(`Stop ${routineName}?`);
  await user.press(within(dialog).getByRole('button', { name: 'Stop' }));
  await screen.findByText(`${routineName} stopped`);
  await user.press(screen.getByRole('button', { name: 'Back to routines' }));
}
