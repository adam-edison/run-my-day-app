import { toRunNoFit, toStepsLeft } from '@run-my-day/core/routine-run';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { RunNoFitPanelProps } from '../routine-run.domain';
import { toStepPath } from '../run-paths';
import { RunStepHeading } from './RunStepHeading.component';
import { StepsLeftList } from './StepsLeftList.component';

export function RunNoFitPanel({ state, now }: RunNoFitPanelProps) {
  const styles = useStyles();
  const { stepTitle, needText, stopText } = toRunNoFit(state, now);
  const step = state.steps[state.currentIndex];

  if (step === undefined) {
    return null;
  }

  const { taskTitle } = step;
  const stepPath = toStepPath(step);
  const sections = toStepsLeft(state);

  return (
    <View role="region" aria-label="Step that does not fit">
      <RunStepHeading title={stepTitle} reason={null}>
        <View style={styles.reasons}>
          {taskTitle !== stepTitle && (
            <ThemedText variant="muted" numberOfLines={2} style={styles.reason}>
              {taskTitle}
            </ThemedText>
          )}
          <ThemedText style={styles.reason}>{needText}</ThemedText>
          <ThemedText variant="muted" style={styles.reason}>
            {stopText}
          </ThemedText>
        </View>
      </RunStepHeading>
      <Button title="Open the step" onPress={() => router.push(stepPath)} />
      <StepsLeftList sections={sections} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  reasons: { marginTop: 10, marginBottom: 18 },
  reason: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
}));
