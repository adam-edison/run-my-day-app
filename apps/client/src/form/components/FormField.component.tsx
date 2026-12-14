import { useId, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { FieldDescriptionInput, FormFieldProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormField({
  label,
  isLabelShown = true,
  leading,
  trailing,
  errorMessage = null,
  errorPlacement = 'belowInput',
  aboveInput,
  isRequired = true,
  ...inputProps
}: FormFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  const errorId = useId();
  const [trailingWidth, setTrailingWidth] = useState(trailingButtonWidth);
  const description = describeField({ message: errorMessage, id: errorId, isRequired });
  const inputStyle = [
    styles.input,
    leading !== undefined && styles.inputWithLeading,
    trailing !== undefined && { paddingRight: trailingWidth + trailingGap },
  ];
  const error = <FormErrorMessage message={errorMessage} nativeID={errorId} />;
  const errorSlots = { aboveInput: null, belowInput: null, [errorPlacement]: error };

  return (
    <View style={styles.field}>
      {isLabelShown && <ThemedText variant="label">{label}</ThemedText>}
      {errorSlots.aboveInput}
      {aboveInput}
      <View style={styles.control}>
        {leading !== undefined && <View style={styles.leading}>{leading}</View>}
        <TextInput
          {...inputProps}
          {...description}
          aria-label={label}
          placeholderTextColor={colors.mutedForeground}
          style={inputStyle}
        />
        {trailing !== undefined && (
          <View
            style={styles.trailing}
            onLayout={({ nativeEvent }) => setTrailingWidth(nativeEvent.layout.width)}
          >
            {trailing}
          </View>
        )}
      </View>
      {errorSlots.belowInput}
    </View>
  );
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
  leading: { position: 'absolute', left: 18, zIndex: 1 },
  trailing: { position: 'absolute', right: 4, zIndex: 1, flexDirection: 'row' },
}));

const trailingButtonWidth = 32;
const trailingGap = 20;
