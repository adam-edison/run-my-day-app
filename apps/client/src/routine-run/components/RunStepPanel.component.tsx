import { toRunEndText } from '@run-my-day/core/routine-run';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunStepPanel({ state, now, onDone, onPause, onStop }: RunStepPanelProps) {
  const styles = useStyles();
  const [isStopOpen, setIsStopOpen] = useState(false);
  const { steps, currentIndex, currentEndsAt, phase, routineName } = state;
  const step = steps[currentIndex];
  const isPaused = phase === 'paused';

  if (step === undefined) {
    return null;
  }

  const stepNumber = currentIndex + 1;
  const progressPercent = (currentIndex / steps.length) * 100;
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
        leftMilliseconds={isPaused ? (state.pausedLeft ?? 0) : currentEndsAt - now}
        totalMilliseconds={step.estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={state.isOvertime}
        isPaused={isPaused}
      />
      <Button title="Done" variant="primary" onPress={onDone} />
      {isPaused ? (
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button title="Resume" onPress={onPause} />
          </View>
          <View style={styles.action}>
            <Button title="Stop" onPress={() => setIsStopOpen(true)} />
          </View>
        </View>
      ) : (
        <Button title="Pause" onPress={onPause} />
      )}
      <Dialog
        title={`Stop ${routineName}?`}
        isOpen={isStopOpen}
        isDismissible
        onClose={() => setIsStopOpen(false)}
        footer={
          <View style={styles.dialogActions}>
            <View style={styles.action}>
              <Button title="Keep running" onPress={() => setIsStopOpen(false)} />
            </View>
            <View style={styles.action}>
              <Button
                title="Stop"
                variant="primary"
                onPress={() => {
                  setIsStopOpen(false);
                  onStop();
                }}
              />
            </View>
          </View>
        }
      >
        <View />
      </Dialog>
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
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 },
  dialogActions: { flexDirection: 'row', gap: spacing.md },
}));
