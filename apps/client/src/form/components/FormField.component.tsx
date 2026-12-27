import { useId, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import {
  type FieldDescriptionInput,
  type FieldMessageInput,
  type FormFieldProps,
  inputPaddingHorizontal,
} from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';
import { FormFieldMessage } from './FormFieldMessage.component';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export function FormField({
  label,
  isLabelShown = true,
  isCompact,
  leading,
  trailing,
  errorMessage = null,
  hint,
  aboveInput,
  isRequired = true,
  valueStyle,
  ...inputProps
}: FormFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  const messageId = useId();
  const [trailingWidth, setTrailingWidth] = useState(trailingButtonWidth);
  const description = describeField({ hint, errorMessage, id: messageId, isRequired });
  const multiline = toMultilineParts(styles, inputProps);
  const inputStyle = [
    styles.input,
    multiline.style,
    leading !== undefined && styles.inputWithLeading,
    trailing !== undefined && { paddingRight: trailingWidth + trailingGap },
    valueStyle,
  ];
  const messages = toMessageSlots({ hint, errorMessage, id: messageId });

  return (
    <View style={[styles.field, isCompact && styles.compactField]}>
      {isLabelShown && <ThemedText variant="label">{label}</ThemedText>}
      {messages.aboveInput}
      {aboveInput}
      <View style={styles.control}>
        {leading !== undefined && <View style={styles.leading}>{leading}</View>}
        {multiline.sizer}
        <AnimatedTextInput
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
      {messages.belowInput}
    </View>
  );
}

function toMultilineParts(
  styles: ReturnType<typeof useStyles>,
  { multiline, value }: TextInputProps
) {
  if (multiline !== true) {
    return { style: null, sizer: null };
  }

  const sizer = (
    <Text aria-hidden style={[styles.input, styles.multilineInput, styles.sizer]}>
      {`${value ?? ''} `}
    </Text>
  );
  return { style: [styles.multilineInput, StyleSheet.absoluteFill], sizer };
}

function toMessageSlots({ hint, errorMessage, id }: FieldMessageInput) {
  if (hint === undefined) {
    const error = <FormErrorMessage message={errorMessage} nativeID={id} />;
    return { aboveInput: null, belowInput: error };
  }

  const message = <FormFieldMessage hint={hint} errorMessage={errorMessage} nativeID={id} />;
  return { aboveInput: message, belowInput: null };
}

function describeField({ hint, errorMessage, id, isRequired }: FieldDescriptionInput) {
  const message = errorMessage ?? hint ?? null;

  if (Platform.OS === 'web') {
    const described = message === null ? {} : { 'aria-describedby': id };
    const invalid = errorMessage === null ? {} : { 'aria-invalid': true };
    return { 'aria-required': isRequired, ...described, ...invalid };
  }

  if (message === null) {
    return {};
  }

  return { accessibilityHint: message };
}

const useStyles = themedStyles((colors, sizes) => ({
  field: { gap: spacing.sm },
  compactField: { gap: spacing.xs },
  control: { justifyContent: 'center' },
  input: {
    height: sizes.inputHeight,
    paddingHorizontal: inputPaddingHorizontal,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  multilineInput: {
    height: 'auto',
    minHeight: sizes.inputHeight * 2,
    paddingVertical: spacing.md,
    borderRadius: radius.base,
    lineHeight: fontSize.body * 1.4,
    textAlignVertical: 'top',
  },
  sizer: { opacity: 0 },
  inputWithLeading: { paddingLeft: 38 },
  leading: { position: 'absolute', left: inputPaddingHorizontal, zIndex: 1 },
  trailing: { position: 'absolute', right: 4, zIndex: 1, flexDirection: 'row' },
}));

const trailingButtonWidth = 32;
const trailingGap = 20;
