import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { RunStepBarProps } from '../routine-run.domain';

export function RunStepBar({ routineName, previousStep, nextStep, onPress }: RunStepBarProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const upNext = nextStep === undefined ? 'Last step' : `Up next: ${nextStep.stepTitle}`;

  return (
    <Pressable role="button" aria-haspopup="dialog" style={styles.bar} onPress={onPress}>
      <View style={styles.texts}>
        <ThemedText variant="label" numberOfLines={1}>
          {routineName}
        </ThemedText>
        {previousStep !== undefined && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.line}>
            Previous: {previousStep.stepTitle}
          </ThemedText>
        )}
        <ThemedText variant="muted" numberOfLines={1} style={styles.line}>
          {upNext}
        </ThemedText>
      </View>
      <ChevronUp size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 68,
    paddingVertical: spacing.md,
    paddingLeft: spacing.xl,
    paddingRight: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
  texts: { flex: 1, minWidth: 0, gap: spacing.xxs },
  line: { fontSize: fontSize.caption },
}));
