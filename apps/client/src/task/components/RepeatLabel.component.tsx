import Repeat from 'lucide-react-native/icons/repeat';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { RepeatLabelProps } from '../task.domain';

export function RepeatLabel({ repeatText, isOneLine = false }: RepeatLabelProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="img" aria-label={`Repeats ${repeatText}`} style={styles.repeat}>
      <Repeat size={13} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText variant="muted" numberOfLines={isOneLine ? 1 : undefined} style={styles.text}>
        {repeatText}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  repeat: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 },
  text: { flexShrink: 1, fontSize: fontSize.caption },
}));
