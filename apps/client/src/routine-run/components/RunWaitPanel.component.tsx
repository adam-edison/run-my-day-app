import { toBackgroundTimeLeft } from '@run-my-day/core/routine-run';
import Check from 'lucide-react-native/icons/check';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunWaitPanelProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';
import { Countdown } from './Countdown.component';
import { OpenStepButton } from './OpenStepButton.component';
import { RunStepHeading } from './RunStepHeading.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunWaitPanel({ step, now, send }: RunWaitPanelProps) {
  const styles = useStyles();
  const { id, stepIndex, stepTitle, estimateSeconds } = step;

  return (
    <View role="region" aria-label="Waiting">
      <RunStepHeading title={stepTitle} reason={null}>
        <ThemedText variant="muted" style={styles.place}>
          Running in the background
        </ThemedText>
      </RunStepHeading>
      <Countdown
        leftMilliseconds={toBackgroundTimeLeft(step, now)}
        totalMilliseconds={estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={false}
        pauseText={null}
      />
      <Button
        title="Done"
        variant="primary"
        icon={Check}
        size="large"
        onPress={() => send({ type: 'backgroundDone', id, stepIndex })}
      />
      <View style={styles.controls}>
        <View style={styles.skip}>
          <Button
            title="Skip"
            icon={SkipForward}
            onPress={() => send({ type: 'backgroundSkipped', id, stepIndex })}
          />
        </View>
        <View style={styles.addTime}>
          <AddTimeButton
            onExtend={addedSeconds => send({ type: 'backgroundExtended', id, addedSeconds })}
          />
        </View>
      </View>
      <OpenStepButton step={step} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  place: { height: 20, lineHeight: 20, textAlign: 'center' },
  controls: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  skip: { flex: 1 },
  addTime: { flex: 1.45 },
}));
