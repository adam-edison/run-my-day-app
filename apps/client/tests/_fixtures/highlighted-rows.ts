import { screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

const highlightColor = '#FBEEDB';

export function readHighlightedRows(listName: string): string[] {
  const links = within(screen.getByLabelText(listName)).queryAllByRole('link');
  const highlighted = links.filter(link =>
    [link, link.parent].some(
      row => StyleSheet.flatten(row?.props.style)?.backgroundColor === highlightColor
    )
  );
  return highlighted.map(link => link.props.accessibilityLabel as string);
}
