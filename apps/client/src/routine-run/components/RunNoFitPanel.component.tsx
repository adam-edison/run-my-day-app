import { toRunNoFit } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { RunNoFitPanelProps } from '../routine-run.domain';
import { RunStepHeading } from './RunStepHeading.component';

export function RunNoFitPanel({ state, now }: RunNoFitPanelProps) {
  const styles = useStyles();
  const { title, stopText } = toRunNoFit(state, now);

  return (
    <View role="region" aria-label="Steps that do not fit">
      <RunStepHeading title={title} reason={null}>
        <ThemedText variant="muted" style={styles.stop}>
          {stopText}
        </ThemedText>
      </RunStepHeading>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  stop: { marginTop: 10, fontSize: 17, lineHeight: 24, textAlign: 'center' },
}));
