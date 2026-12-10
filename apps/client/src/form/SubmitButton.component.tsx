import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors.theme';
import type { SubmitButtonProps } from './form.domain';

export function SubmitButton({ title, busyTitle, isBusy, onPress }: SubmitButtonProps) {
  const buttonStyle = [styles.button, isBusy && styles.busyButton];

  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      disabled={isBusy}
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
  busyButton: { opacity: 0.5 },
  title: { color: colors.buttonText },
});
