import { screen, userEvent, within } from '@testing-library/react-native';

export async function pressArea(
  name: 'Home' | 'Plan' | 'Progress' | 'Music',
  user = userEvent.setup()
): Promise<void> {
  const areas = screen.getByLabelText('Areas');
  await user.press(within(areas).getByRole('tab', { name }));
}

export function getArea(name: 'Home' | 'Plan' | 'Progress' | 'Music') {
  const areas = screen.getByLabelText('Areas');
  return within(areas).getByRole('tab', { name });
}
