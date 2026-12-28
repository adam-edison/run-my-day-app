import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { RunWaitPanelProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';
import { Countdown } from './Countdown.component';
import { RunStepHeading } from './RunStepHeading.component';

const MILLISECONDS_PER_SECOND = 1000;

export function RunWaitPanel({ step, now, onExtend }: RunWaitPanelProps) {
  const styles = useStyles();
  const { stepTitle, estimateSeconds, endsAt } = step;

  return (
    <View role="region" aria-label="Waiting">
      <RunStepHeading title={stepTitle} reason={null}>
        <ThemedText variant="muted" style={styles.place}>
          In the background
        </ThemedText>
      </RunStepHeading>
      <Countdown
        leftMilliseconds={endsAt - now}
        totalMilliseconds={estimateSeconds * MILLISECONDS_PER_SECOND}
        isOvertime={false}
        pauseText={null}
      />
      <AddTimeButton onExtend={onExtend} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  place: { height: 20, lineHeight: 20, textAlign: 'center' },
}));
