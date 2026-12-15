import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

export function readUnsupportedBuildMessageColors() {
  const message = screen.getByTestId('unsupported-build-message');
  const title = screen.getByRole('heading', { name: 'Run My Day needs an update' });
  const text = screen.getByText(/no longer works with the server/);
  return {
    background: StyleSheet.flatten(message.props.style).backgroundColor,
    title: StyleSheet.flatten(title.props.style).color,
    text: StyleSheet.flatten(text.props.style).color,
  };
}
