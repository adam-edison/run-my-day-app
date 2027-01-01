import Ban from 'lucide-react-native/icons/ban';
import { StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';

export function NotAllowedSign() {
  const { destructive } = useThemeColors();

  return (
    <View role="img" aria-label="Not allowed here" style={styles.sign}>
      <Ban size={20} color={destructive} strokeWidth={2.5} aria-hidden />
    </View>
  );
}

const styles = StyleSheet.create({
  sign: { flexGrow: 1, flexShrink: 0, alignItems: 'flex-end', pointerEvents: 'none' },
});
