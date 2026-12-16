import { screen, within } from '@testing-library/react-native';

export function readTaskTitles(): string[] {
  const links = within(screen.getByLabelText('Tasks')).getAllByRole('link');
  return links.map(link => {
    const [title] = within(link).getAllByText(/\S/);
    return String(title?.props.children);
  });
}
