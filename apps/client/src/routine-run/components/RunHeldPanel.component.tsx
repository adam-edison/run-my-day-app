import { listRunStopNotes, NOT_STARTED, toStepTimeLeft } from '@run-my-day/core/routine-run';
import Check from 'lucide-react-native/icons/check';
import Play from 'lucide-react-native/icons/play';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunStepPanelProps } from '../routine-run.domain';
import { Countdown } from './Countdown.component';
import { OpenStepButton } from './OpenStepButton.component';
import { RunStepName } from './RunStepName.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunHeldPanel({ state, now, send }: RunStepPanelProps) {
  const styles = useStyles();
  const step = state.steps[state.currentIndex];

  if (step === undefined) {
    return null;
  }

  return (
    <View role="region" aria-label="Current step">
      <RunStepName step={step} stopNotes={listRunStopNotes(state, now)} />
      <Countdown
        leftMilliseconds={toStepTimeLeft(state, now)}
        totalMilliseconds={step.estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={false}
        pauseText={NOT_STARTED}
      />
      <Button
        title="Start"
        variant="primary"
        icon={Play}
        size="large"
        onPress={() => send({ type: 'stepStartConfirmed' })}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Done" icon={Check} onPress={() => send({ type: 'doneConfirmed' })} />
        </View>
        <View style={styles.action}>
          <Button title="Skip" icon={SkipForward} onPress={() => send({ type: 'stepSkipped' })} />
        </View>
      </View>
      <OpenStepButton step={step} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  action: { flex: 1 },
}));
