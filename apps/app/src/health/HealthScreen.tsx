import { StyleSheet, Text, View } from 'react-native';

import { SignOutButton } from '../authentication/SignOutButton';
import { useHealthMessage } from './use-health-message';

export function HealthScreen() {
  const message = useHealthMessage();

  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header">Run My Day</Text>
      <Text>{message}</Text>
      <SignOutButton />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
