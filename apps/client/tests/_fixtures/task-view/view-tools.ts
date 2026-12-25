import { screen, type userEvent } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function openViews(user: User) {
  await user.press(await screen.findByRole('button', { name: /^View, / }));
  return screen.findByLabelText('Views');
}

export async function openFilters(user: User) {
  await user.press(screen.getByRole('button', { name: 'More' }));
  await user.press(screen.getByRole('menuitem', { name: /^Filter/ }));
  return screen.getByLabelText('Filters');
}

export async function openSorts(user: User) {
  await user.press(screen.getByRole('button', { name: 'More' }));
  await user.press(screen.getByRole('menuitem', { name: /^Sort/ }));
  return screen.getByLabelText('Sorts');
}

export async function closeSheet(user: User) {
  await user.press(screen.getByRole('button', { name: 'Close' }));
}
