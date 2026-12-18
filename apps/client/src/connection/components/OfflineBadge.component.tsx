import CloudOff from 'lucide-react-native/icons/cloud-off';
import { Pressable, Text, View } from 'react-native';

import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { OfflineBadgeProps } from '../connection.domain';
import { OfflineReasons } from './OfflineReasons.component';

export function OfflineBadge({ connection }: OfflineBadgeProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const reasons = useMenuAnchor();
  const isDotShown = connection.hasUnseenCause && !reasons.isOpen;

  return (
    <View role="status" style={styles.status}>
      <Pressable
        role="button"
        aria-haspopup="dialog"
        aria-expanded={reasons.isOpen}
        hitSlop={spacing.sm}
        style={styles.badge}
        onPress={event => {
          connection.markCausesSeen();
          reasons.open(event);
        }}
      >
        <CloudOff
          size={15}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
        <Text style={styles.label}>Offline</Text>
        {isDotShown && <View role="img" aria-label="New offline reason" style={styles.dot} />}
      </Pressable>
      <OfflineReasons
        isOpen={reasons.isOpen}
        top={reasons.anchor?.top ?? null}
        offlineCauses={connection.offlineCauses}
        onClose={() => {
          connection.markCausesSeen();
          reasons.close();
        }}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  status: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 32,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
  },
  dot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.newBadge,
  },
}));
