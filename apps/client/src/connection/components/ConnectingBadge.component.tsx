import { ActivityIndicator, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';

export function ConnectingBadge() {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="status" style={styles.badge}>
      <ActivityIndicator size={15} color={colors.mutedForeground} />
      <Text style={styles.label}>Connecting…</Text>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 28,
    paddingHorizontal: spacing.xs,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
  },
}));
