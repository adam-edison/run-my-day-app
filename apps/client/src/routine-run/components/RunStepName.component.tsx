import { toRunPlaces } from '@run-my-day/core/routine-run';
import { Fragment } from 'react';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunStepNameProps } from '../routine-run.domain';
import { RunStepHeading } from './RunStepHeading.component';
import { RunStopLine } from './RunStopLine.component';

export function RunStepName({ step, stopNotes }: RunStepNameProps) {
  const styles = useStyles();
  const places = toRunPlaces(step);
  const reason = step.returned === undefined ? null : `Resuming ${step.taskTitle}`;
  const placeText = places
    .map(({ groupName, positionText }) => `${groupName} ${positionText}`.trim())
    .join(', ');

  return (
    <RunStepHeading title={step.stepTitle} reason={reason}>
      {(placeText !== '' || stopNotes.length === 0) && (
        <View
          role={placeText === '' ? undefined : 'group'}
          aria-label={placeText === '' ? undefined : placeText}
          style={styles.place}
        >
          {places.map(({ groupName, positionText }, index) => (
            <Fragment key={index}>
              {groupName !== '' && (
                <ThemedText variant="muted" numberOfLines={1} style={styles.groupName}>
                  {groupName}
                </ThemedText>
              )}
              <ThemedText variant="muted" numberOfLines={1} style={styles.position}>
                {index === places.length - 1 ? positionText : `${positionText},`}
              </ThemedText>
            </Fragment>
          ))}
        </View>
      )}
      {stopNotes.map(note => (
        <RunStopLine key={note.blockName} note={note} />
      ))}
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
