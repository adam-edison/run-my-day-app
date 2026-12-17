import CloudOff from 'lucide-react-native/icons/cloud-off';
import { useContext } from 'react';
import { Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { SyncStateContext } from '../sync-state.context';

export function OfflineBadge() {
  const styles = useStyles();
  const colors = useThemeColors();
  const { isOffline } = useContext(SyncStateContext);

  if (!isOffline) {
    return null;
  }

  return (
    <View role="status" style={styles.badge}>
      <CloudOff
        size={14}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      <Text style={styles.label}>Offline</Text>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
  },
}));
