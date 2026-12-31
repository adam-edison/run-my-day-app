import { toBackgroundTimeLeft } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { RunWaitPanelProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';
import { Countdown } from './Countdown.component';
import { OpenStepButton } from './OpenStepButton.component';
import { RunStepHeading } from './RunStepHeading.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunWaitPanel({ step, now, onExtend }: RunWaitPanelProps) {
  const styles = useStyles();
  const { stepTitle, estimateSeconds } = step;

  return (
    <View role="region" aria-label="Waiting">
      <RunStepHeading title={stepTitle} reason={null}>
        <ThemedText variant="muted" style={styles.place}>
          In the background
        </ThemedText>
      </RunStepHeading>
      <Countdown
        leftMilliseconds={toBackgroundTimeLeft(step, now)}
        totalMilliseconds={estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={false}
        pauseText={null}
      />
      <AddTimeButton onExtend={onExtend} />
      <OpenStepButton step={step} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  place: { height: 20, lineHeight: 20, textAlign: 'center' },
}));
