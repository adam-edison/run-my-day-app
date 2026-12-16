import IterationCw from 'lucide-react-native/icons/iteration-cw';
import { Pressable } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { StepLoopButtonProps } from '../step.domain';

export function StepLoopButton({ name, loopCount, canEdit, onPress }: StepLoopButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const loopText = loopCount === 1 ? '1 loop' : `${loopCount} loops`;

  return (
    <Pressable
      role="button"
      aria-label={`Change the loop count of ${name}, ${loopText}`}
      disabled={!canEdit}
      style={[styles.button, !canEdit && styles.disabledButton]}
      onPress={onPress}
    >
      <IterationCw
        size={18}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      {loopCount > 1 && (
        <ThemedText variant="muted" style={styles.count}>
          {`× ${loopCount}`}
        </ThemedText>
      )}
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minWidth: 32,
    height: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  disabledButton: { opacity: 0.4 },
  count: { fontSize: fontSize.caption },
}));
