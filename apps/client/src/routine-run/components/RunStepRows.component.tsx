import { toRunOutline, toStepTimeText } from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { RunStepRowsProps } from '../routine-run.domain';
import { RunOutlineRow } from './RunOutlineRow.component';

export function RunStepRows({ state, now, onCurrentRowLayout }: RunStepRowsProps) {
  const { steps, currentIndex, skippedIndexes } = state;
  const [pressedKeys, setPressedKeys] = useState<ReadonlySet<string>>(new Set());
  const lines = useMemo(
    () => toRunOutline({ steps, currentIndex, skippedIndexes }, pressedKeys),
    [steps, currentIndex, skippedIndexes, pressedKeys]
  );

  return (
    <View role="list" aria-label="Steps in this run">
      {lines.map((line, index) => {
        const isCurrent = line.phase === 'current';
        return (
          <RunOutlineRow
            key={line.key}
            line={line}
            index={index}
            timeText={isCurrent ? toStepTimeText(state, now) : formatEstimate(line.estimateSeconds)}
            onPress={() => setPressedKeys(keys => toToggledKeys(keys, line.key))}
            onLayoutTop={isCurrent ? onCurrentRowLayout : undefined}
          />
        );
      })}
    </View>
  );
}

function toToggledKeys(keys: ReadonlySet<string>, key: string): ReadonlySet<string> {
  const toggled = new Set(keys);

  if (!toggled.delete(key)) {
    toggled.add(key);
  }

  return toggled;
}
