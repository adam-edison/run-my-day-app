import { screen, within } from '@testing-library/react-native';

export function readNotesTexts(): string[] {
  const notes = screen.getByRole('region', { name: 'Notes' });
  return within(notes)
    .getAllByText(/\w/)
    .map(text => text.props.children)
    .filter(text => typeof text === 'string');
}
