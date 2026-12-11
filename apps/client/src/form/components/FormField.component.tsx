import { useId } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { FormFieldProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormField({ label, errorMessage = null, ...inputProps }: FormFieldProps) {
  const requiredLabel = `${label} (required)`;
  const styles = useStyles();

  const errorId = useId();
  const description = describeError(errorMessage, errorId);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">{requiredLabel}</ThemedText>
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

const useStyles = themedStyles((colors, sizes) => ({
  field: { gap: spacing.sm },
  input: {
    height: sizes.inputHeight,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
}));
