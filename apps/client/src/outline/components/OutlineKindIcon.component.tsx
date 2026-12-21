import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Layers from 'lucide-react-native/icons/layers';
import Timer from 'lucide-react-native/icons/timer';
import { View } from 'react-native';

import { RoutineIcon } from '../../routine/components/RoutineIcon.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { OutlineKindIconProps } from '../outline.domain';

export function OutlineKindIcon({ kind, isHere }: OutlineKindIconProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  if (kind === 'routine') {
    return (
      <View aria-hidden style={styles.slot}>
        <RoutineIcon />
      </View>
    );
  }

  if (kind === 'task') {
    return (
      <View aria-hidden style={styles.slot}>
        <View style={styles.circle}>
          <ClipboardList size={16} color={colors.accentForeground} strokeWidth={iconStrokeWidth} />
        </View>
      </View>
    );
  }

  if (kind === 'group') {
    return (
      <View aria-hidden style={styles.slot}>
        <View style={styles.tile}>
          <Layers size={14} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} />
        </View>
      </View>
    );
  }

  return (
    <View aria-hidden style={styles.slot}>
      <Timer
        size={16}
        color={isHere ? colors.accentForeground : colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  slot: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: colors.input,
    borderRadius: spacing.sm,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
}));
