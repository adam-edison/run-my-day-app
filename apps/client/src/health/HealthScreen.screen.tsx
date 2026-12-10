import { StyleSheet, Text, View } from 'react-native';

import { SignOutButton } from '../authentication/SignOutButton.component';
import { useHealthMessage } from './use-health-message.hook';

export function HealthScreen() {
  const message = useHealthMessage();

  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header">Run My Day</Text>
      <Text aria-live="polite">{message}</Text>
      <SignOutButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
