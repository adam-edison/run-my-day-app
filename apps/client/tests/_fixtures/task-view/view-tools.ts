import { screen, type userEvent, within } from '@testing-library/react-native';

type User = ReturnType<typeof userEvent.setup>;

export async function openViews(user: User) {
  await user.press(await screen.findByRole('button', { name: /^View, / }));
  return screen.findByLabelText('Views');
}

export async function chooseView(user: User, name: string): Promise<void> {
  const views = await openViews(user);
  await user.press(await within(views).findByRole('button', { name }));
}

export async function openViewMenu(user: User, name: string): Promise<void> {
  const views = await openViews(user);
  await user.press(await within(views).findByRole('button', { name: `More for ${name}` }));
}

export async function readViewRows(user: User): Promise<string[]> {
  const views = within(await openViews(user));
  const rows = await views.findAllByRole('button', { name: /^(?!More for )/ });
  return rows.map(row =>
    within(row)
      .getAllByText(/\S/)
      .map(text => String(text.props.children))
      .join('')
  );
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

export async function openLimit(user: User) {
  await user.press(screen.getByRole('button', { name: 'More' }));
  await user.press(screen.getByRole('menuitem', { name: /^Limit/ }));
  return screen.getByLabelText('Limit by');
}

export async function closeSheet(user: User) {
  await user.press(screen.getByRole('button', { name: 'Close' }));
}
