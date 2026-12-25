import { toRunEndText } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import type { RunProgressProps } from '../routine-run.domain';

export function RunProgress({ state, now }: RunProgressProps) {
  const styles = useStyles();
  const { steps, currentIndex, pausedAt } = state;
  const stepNumber = currentIndex + 1;
  const progressPercent = (currentIndex / steps.length) * 100;

  return (
    <View style={styles.progress}>
      <View style={styles.line}>
        <ThemedText variant="label">
          Step {stepNumber} of {steps.length}
        </ThemedText>
        <ThemedText variant="muted" style={styles.endTime}>
          {pausedAt === null ? `ends ${toRunEndText(state, now)}` : 'Paused'}
        </ThemedText>
      </View>
      <View
        role="progressbar"
        aria-label="Run progress"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={currentIndex}
        style={styles.track}
      >
        <View style={[styles.bar, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  progress: { gap: spacing.sm },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  endTime: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
  track: {
    height: 4,
    overflow: 'hidden',
    borderRadius: radius.base,
    backgroundColor: colors.border,
  },
  bar: { height: '100%', backgroundColor: colors.mutedForeground },
}));
