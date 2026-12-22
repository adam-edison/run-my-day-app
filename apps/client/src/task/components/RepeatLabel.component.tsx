import Repeat from 'lucide-react-native/icons/repeat';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { taskRowDetailText, type RepeatLabelProps } from '../task-row.domain';

export function RepeatLabel({ repeatText }: RepeatLabelProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const label = repeatText === null ? "Doesn't repeat" : `Repeats ${repeatText}`;

  return (
    <View role="img" aria-label={label} style={styles.repeat}>
      <View style={styles.icon}>
        <Repeat
          size={13}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </View>
      <ThemedText variant="muted" numberOfLines={1} style={styles.text}>
        {repeatText ?? "Doesn't repeat"}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  repeat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minWidth: 0 },
  icon: { flexShrink: 0 },
  text: { ...taskRowDetailText, flexShrink: 1 },
}));
