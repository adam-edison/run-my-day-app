import { toRunPlace } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { RunStepNameProps } from '../routine-run.domain';

export function RunStepName({ step }: RunStepNameProps) {
  const styles = useStyles();
  const { groupName, positionText } = toRunPlace(step);
  const placeText = `${groupName} ${positionText}`.trim();

  return (
    <View>
      <ThemedText
        role="heading"
        aria-level={2}
        aria-label={step.stepTitle}
        numberOfLines={2}
        style={styles.name}
      >
        {step.stepTitle}
      </ThemedText>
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
    </View>
  );
}

const useStyles = themedStyles(() => ({
  name: { fontFamily: fontFamily.semibold, fontSize: 33, lineHeight: 40, textAlign: 'center' },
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
