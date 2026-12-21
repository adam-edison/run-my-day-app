import { toRunEndText } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';
import { RunControls } from './RunControls.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunStepPanel({ state, now, onDone, onPause, onResume, onStop }: RunStepPanelProps) {
  const styles = useStyles();
  const { routineName, steps, currentIndex, currentEndsAt, pausedAt } = state;
  const step = steps[currentIndex];

  if (step === undefined) {
    return null;
  }

  const stepNumber = currentIndex + 1;
  const progressPercent = (currentIndex / steps.length) * 100;
  const isPaused = pausedAt !== null;
  const isTaskNamed = step.taskTitle !== step.stepTitle;

  return (
    <Card role="region" aria-label="Current step" style={styles.panel}>
      <View style={styles.progress}>
        <View style={styles.progressLine}>
          <ThemedText variant="label">
            Step {stepNumber} of {steps.length}
          </ThemedText>
          <ThemedText variant="muted" style={styles.endTime}>
            {isPaused ? 'Paused' : `ends ${toRunEndText(state, now)}`}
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
      <View style={styles.names}>
        {isTaskNamed && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.centered}>
            {step.taskTitle}
          </ThemedText>
        )}
        <ThemedText
          role="heading"
          aria-level={2}
          aria-label={step.stepTitle}
          variant="pageTitle"
          numberOfLines={2}
          style={styles.centered}
        >
          {step.stepTitle}
        </ThemedText>
      </View>
      <Countdown
        leftMilliseconds={currentEndsAt - (pausedAt ?? now)}
        totalMilliseconds={step.estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={state.isOvertime}
        isPaused={isPaused}
      />
      <Button title="Done" variant="primary" onPress={onDone} />
      <RunControls
        routineName={routineName}
        isPaused={isPaused}
        onPause={onPause}
        onResume={onResume}
        onStop={onStop}
      />
    </Card>
  );
}

const useStyles = themedStyles(colors => ({
  panel: { flex: 1, minWidth: 0 },
  progress: { gap: spacing.sm },
  progressLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  endTime: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
  track: {
    height: 4,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  bar: { height: '100%', backgroundColor: colors.mutedForeground },
  names: { gap: spacing.xs },
  centered: { textAlign: 'center' },
}));
