import { toRunOutline } from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';
import { useMemo } from 'react';
import { View } from 'react-native';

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
    <View role="list" aria-label="Steps in this run">
      {lines.map((line, index) => {
        const isCurrent = line.phase === 'current';
        const estimateText = formatEstimate(line.estimateSeconds);
        return (
          <RunOutlineRow
            key={line.key}
            line={line}
            index={index}
            timeText={isCurrent ? (currentTimeText ?? estimateText) : estimateText}
            onLayoutTop={isCurrent ? onCurrentRowLayout : undefined}
          />
        );
      })}
    </View>
  );
}
