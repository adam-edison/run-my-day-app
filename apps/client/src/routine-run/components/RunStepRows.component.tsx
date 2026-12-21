import { toRunOutline } from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { RunStepRowsProps } from '../routine-run.domain';
import { RunOutlineRow } from './RunOutlineRow.component';

export function RunStepRows({
  routineName,
  steps,
  currentIndex,
  currentTimeText,
  onCurrentRowLayout,
}: RunStepRowsProps) {
  const lines = useMemo(
    () => toRunOutline({ routineName, steps, currentIndex }),
    [routineName, steps, currentIndex]
  );

  return (
    <View role="list" aria-label="Steps in this run" style={styles.list}>
      {lines.map(line => {
        const isCurrent = line.phase === 'current';
        const estimateText = formatEstimate(line.estimateSeconds);
        return (
          <RunOutlineRow
            key={line.key}
            line={line}
            timeText={isCurrent ? (currentTimeText ?? estimateText) : estimateText}
            onLayoutTop={isCurrent ? onCurrentRowLayout : undefined}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xxs },
});
