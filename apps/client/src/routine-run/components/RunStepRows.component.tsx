import { toRunOutline } from '@run-my-day/core/routine-run';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { RunStepRowsProps } from '../routine-run.domain';
import { RunOutlineRow } from './RunOutlineRow.component';

export function RunStepRows({
  routineName,
  steps,
  currentIndex,
  onCurrentRowLayout,
}: RunStepRowsProps) {
  const lines = useMemo(
    () => toRunOutline({ routineName, steps, currentIndex }),
    [routineName, steps, currentIndex]
  );

  return (
    <View role="list" aria-label="Steps in this run" style={styles.list}>
      {lines.map(line => (
        <RunOutlineRow
          key={line.key}
          line={line}
          onLayoutTop={line.phase === 'current' ? onCurrentRowLayout : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xxs },
});
