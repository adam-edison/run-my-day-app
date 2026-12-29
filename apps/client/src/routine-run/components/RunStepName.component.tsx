import { toRunPlace } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunStepNameProps } from '../routine-run.domain';
import { RunStepHeading } from './RunStepHeading.component';

export function RunStepName({ step }: RunStepNameProps) {
  const styles = useStyles();
  const { groupName, positionText } = toRunPlace(step);
  const reason = step.returned === undefined ? null : `Resuming ${step.taskTitle}`;
  const placeText = `${groupName} ${positionText}`.trim();

  return (
    <RunStepHeading title={step.stepTitle} reason={reason}>
      <View
        role={placeText === '' ? undefined : 'group'}
        aria-label={placeText === '' ? undefined : placeText}
        style={styles.place}
      >
        {groupName !== '' && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.groupName}>
            {groupName}
          </ThemedText>
        )}
        {positionText !== '' && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.position}>
            {positionText}
          </ThemedText>
        )}
      </View>
    </RunStepHeading>
  );
}

const useStyles = themedStyles(() => ({
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 20,
  },
  groupName: { flexShrink: 1, minWidth: 0 },
  position: { flexShrink: 0 },
}));
