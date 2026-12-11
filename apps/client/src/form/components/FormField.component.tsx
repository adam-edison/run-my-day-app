import { useId } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '../../theme/theme.domain';
import type { FormFieldProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormField({ label, errorMessage = null, ...inputProps }: FormFieldProps) {
  const requiredLabel = `${label} (required)`;

  const errorId = useId();
  const description = describeError(errorMessage, errorId);

  return (
    <View style={styles.field}>
      <Text>{requiredLabel}</Text>
      <TextInput {...inputProps} {...description} aria-label={requiredLabel} style={styles.input} />
      <FormErrorMessage message={errorMessage} nativeID={errorId} />
    </View>
  );
}

function describeError(message: string | null, id: string) {
  if (message === null) {
    return {};
  }

  if (Platform.OS === 'web') {
    return { 'aria-invalid': true, 'aria-describedby': id };
  }

  return { accessibilityHint: message };
}

const styles = StyleSheet.create({
  field: { gap: 4 },
  input: { padding: 12, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 4 },
});
