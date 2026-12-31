import { toPauseText, toStepTimeLeft } from '@run-my-day/core/routine-run';
import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { toPressTime } from '../press-time.helpers';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';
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

  return (
    <View role="region" aria-label="Current step">
      <RunStepName step={step} />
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
        onPress={event => send({ type: 'doneConfirmed', pressedAt: toPressTime(event) })}
      />
      <RunControls
        name={name}
        currentIndex={currentIndex}
        isPaused={isPaused}
        onExtend={addedSeconds => send({ type: 'extended', addedSeconds })}
        onPause={() => send({ type: 'paused' })}
        onResume={() => send({ type: 'resumed' })}
        onSkip={event => send({ type: 'stepSkipped', pressedAt: toPressTime(event) })}
        onStop={() => send({ type: 'stopConfirmed' })}
      />
    </View>
  );
}
