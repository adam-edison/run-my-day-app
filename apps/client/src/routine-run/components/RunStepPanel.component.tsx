import { listRunStopNotes, toPauseText, toStepTimeLeft } from '@run-my-day/core/routine-run';
import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';
import { OpenStepButton } from './OpenStepButton.component';
import { RunControls } from './RunControls.component';
import { RunStepName } from './RunStepName.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunStepPanel({ state, now, send }: RunStepPanelProps) {
  const { name, steps, currentIndex, pausedAt } = state;
  const step = steps[currentIndex];

  if (step === undefined) {
    return null;
  }

  const isPaused = pausedAt !== null;
  const stopNotes = listRunStopNotes(state, now);

  return (
    <View role="region" aria-label="Current step">
      <RunStepName step={step} stopNotes={stopNotes} />
      <Countdown
        leftMilliseconds={toStepTimeLeft(state, now)}
        totalMilliseconds={step.estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={state.isOvertime}
        pauseText={isPaused ? toPauseText(state, now) : null}
      />
      <Button
        title="Done"
        variant="primary"
        icon={Check}
        size="large"
        onPress={() => send({ type: 'doneConfirmed' })}
      />
      <RunControls
        name={name}
        currentIndex={currentIndex}
        isPaused={isPaused}
        canStop={state.source.type !== 'block'}
        onExtend={addedSeconds => send({ type: 'extended', addedSeconds })}
        onPause={() => send({ type: 'paused' })}
        onResume={() => send({ type: 'resumed' })}
        onSkip={() => send({ type: 'stepSkipped' })}
        onStop={() => send({ type: 'stopConfirmed' })}
      />
      <OpenStepButton step={step} />
    </View>
  );
}
