import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors } from '../theme/colors';

interface FormFieldProps extends TextInputProps {
  label: string;
}

export function FormField({ label, ...inputProps }: FormFieldProps) {
  const requiredLabel = `${label} (required)`;

  return (
    <View style={styles.field}>
      <Text>{requiredLabel}</Text>
      <TextInput {...inputProps} aria-label={requiredLabel} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 4 },
  input: { padding: 12, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 4 },
});
