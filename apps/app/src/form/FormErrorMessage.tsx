import { StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';

interface FormErrorMessageProps {
  message: string | null;
}

export function FormErrorMessage({ message }: FormErrorMessageProps) {
  if (message === null) {
    return null;
  }

  return (
    <Text role="alert" style={styles.message}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  message: { color: colors.errorText },
});
