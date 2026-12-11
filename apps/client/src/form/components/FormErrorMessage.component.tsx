import { StyleSheet, Text } from 'react-native';

import { colors } from '../../theme/theme.domain';
import type { FormErrorMessageProps } from '../form.domain';

export function FormErrorMessage({ message, nativeID }: FormErrorMessageProps) {
  if (message === null || message === '') {
    return null;
  }

  return (
    <Text nativeID={nativeID} role="alert" style={styles.message}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  message: { color: colors.errorText },
});
