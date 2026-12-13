import { useId } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { FieldDescriptionInput, FormFieldProps, InputStyleInput } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormField({
  label,
  isLabelShown = true,
  leading,
  trailing,
  errorMessage = null,
  isRequired = true,
  isHighlighted = false,
  ...inputProps
}: FormFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  const errorId = useId();
  const description = describeField({ message: errorMessage, id: errorId, isRequired });
  const inputStyle = toInputStyle(styles, {
    hasLeading: leading !== undefined,
    hasTrailing: trailing !== undefined,
    isHighlighted,
  });

  return (
    <View style={styles.field}>
      {isLabelShown && <ThemedText variant="label">{label}</ThemedText>}
      <View style={styles.control}>
        {leading !== undefined && <View style={styles.leading}>{leading}</View>}
        <TextInput
          {...inputProps}
          {...description}
          aria-label={label}
          placeholderTextColor={colors.mutedForeground}
          style={inputStyle}
        />
        {trailing !== undefined && <View style={styles.trailing}>{trailing}</View>}
      </View>
      <FormErrorMessage message={errorMessage} nativeID={errorId} />
    </View>
  );
}

function toInputStyle(
  styles: ReturnType<typeof useStyles>,
  { hasLeading, hasTrailing, isHighlighted }: InputStyleInput
) {
  return [
    styles.input,
    hasLeading && styles.inputWithLeading,
    hasTrailing && styles.inputWithTrailing,
    isHighlighted && styles.highlightedInput,
  ];
}

function describeField({ message, id, isRequired }: FieldDescriptionInput) {
  if (Platform.OS === 'web') {
    const error = message === null ? {} : { 'aria-invalid': true, 'aria-describedby': id };
    return { 'aria-required': isRequired, ...error };
  }

  if (message === null) {
    return {};
  }

  return { accessibilityHint: message };
}

const useStyles = themedStyles((colors, sizes) => ({
  field: { gap: spacing.sm },
  control: { justifyContent: 'center' },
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
  inputWithLeading: { paddingLeft: 46 },
  inputWithTrailing: { paddingRight: 52 },
  highlightedInput: { borderColor: colors.primary },
  leading: { position: 'absolute', left: 18, zIndex: 1 },
  trailing: { position: 'absolute', right: 4, zIndex: 1 },
}));
