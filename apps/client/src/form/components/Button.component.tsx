import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../../theme/theme.domain';
import type { ButtonProps } from '../form.domain';

export function Button({ title, disabled, 'aria-busy': isBusy, onPress }: ButtonProps) {
  const buttonStyle = [styles.button, disabled && styles.disabledButton];

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      disabled={disabled}
      style={buttonStyle}
      onPress={onPress}
    >
      <Text style={styles.title}>{title}</Text>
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
