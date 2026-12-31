import { screen, within } from '@testing-library/react-native';

export function readTaskTitles(): string[] {
  const links = within(screen.getByLabelText('Tasks')).getAllByRole('link');
  return links.map(link => {
    const [title] = within(link).getAllByText(/\S/);
    return String(title?.props.children);
  });
}

export function readLimitHeadings(): string[] {
  const headings = within(screen.getByLabelText('Tasks')).queryAllByRole('heading');
  return headings.map(heading => String(heading.props.children));
}
