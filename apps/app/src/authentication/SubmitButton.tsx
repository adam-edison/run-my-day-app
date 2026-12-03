import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';

interface SubmitButtonProps {
  title: string;
  onPress: () => void;
}

export function SubmitButton({ title, onPress }: SubmitButtonProps) {
  return (
    <Pressable role="button" style={styles.button} onPress={onPress}>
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
  title: { color: colors.buttonText },
});
