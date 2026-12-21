import { StyleSheet } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';
import { RunControls } from './RunControls.component';
import { RunProgress } from './RunProgress.component';
import { RunStepNames } from './RunStepNames.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunStepPanel({ state, now, onDone, onPause, onResume, onStop }: RunStepPanelProps) {
  const { routineName, steps, currentIndex, currentEndsAt, pausedAt } = state;
  const step = steps[currentIndex];

  if (step === undefined) {
    return null;
  }

  const isPaused = pausedAt !== null;

  return (
    <Card role="region" aria-label="Current step" style={styles.panel}>
      <RunProgress state={state} now={now} />
      <RunStepNames step={step} />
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

const styles = StyleSheet.create({
  panel: { flex: 1, minWidth: 0 },
});
