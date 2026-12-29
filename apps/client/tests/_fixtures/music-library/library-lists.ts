import { within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

export function readLinkNames(list: string): string[] {
  const links = within(screen.getByLabelText(list)).getAllByRole('link');
  return links.map(link => String(link.props['aria-label'] ?? link.props.accessibilityLabel));
}
