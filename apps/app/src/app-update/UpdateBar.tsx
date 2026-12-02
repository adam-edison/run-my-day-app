import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { updateApp } from './app-update';
import { useAppUpdate } from './use-app-update';

export function UpdateBar() {
  const { isReady } = useAppUpdate();

  if (!isReady) {
    return null;
  }

  return (
    <View style={styles.bar} role="status">
      <Text style={styles.text}>A new version is ready</Text>
      <Pressable role="button" onPress={() => void updateApp()}>
        <Text style={styles.button}>Update</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    padding: 12,
    backgroundColor: colors.barBackground,
  },
  text: { color: colors.barText },
  button: { color: colors.barText, textDecorationLine: 'underline' },
});
