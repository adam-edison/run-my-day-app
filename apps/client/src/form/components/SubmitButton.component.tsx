import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../../theme/theme.domain';
import type { SubmitButtonProps } from '../form.domain';

export function SubmitButton({ title, busyTitle, isBusy, disabled, onPress }: SubmitButtonProps) {
  const isDisabled = isBusy || disabled;
  const buttonStyle = [styles.button, isDisabled && styles.disabledButton];

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      disabled={isDisabled}
      style={buttonStyle}
      onPress={onPress}
    >
      <Text style={styles.title}>{isBusy ? busyTitle : title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 4,
    backgroundColor: colors.buttonBackground,
  },
  disabledButton: { opacity: 0.5 },
  title: { color: colors.buttonText },
});
