import {
  type RoutineRunState,
  type RunOutlineLine,
  toCountdownText,
  toRunOutline,
  toStepTimeText,
} from '@run-my-day/core/routine-run';
import { formatEstimate } from '@run-my-day/core/task';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { RunStepRowsProps } from '../run-steps.domain';
import { RunOutlineRow } from './RunOutlineRow.component';

export function RunStepRows({ state, now, onCurrentRowLayout }: RunStepRowsProps) {
  const [pressedKeys, setPressedKeys] = useState<ReadonlySet<string>>(new Set());
  const lines = useMemo(() => toRunOutline(state, pressedKeys), [state, pressedKeys]);
  const playedPhase = state.phase === 'waiting' ? 'background' : 'current';

  return (
    <View role="list" aria-label="Steps in this run">
      {lines.map((line, index) => (
        <RunOutlineRow
          key={line.key}
          line={line}
          index={index}
          timeText={toLineTimeText(line, state, now)}
          onPress={() => setPressedKeys(keys => toToggledKeys(keys, line.key))}
          onLayoutTop={line.phase === playedPhase ? onCurrentRowLayout : undefined}
        />
      ))}
    </View>
  );
}

function toLineTimeText(line: RunOutlineLine, state: RoutineRunState, now: number): string {
  const { phase, backgroundEndsAt, estimateSeconds } = line;

  if (phase === 'current' && state.phase !== 'notFitting') {
    return toStepTimeText(state, now);
  }

  return backgroundEndsAt === null
    ? formatEstimate(estimateSeconds)
    : `${toCountdownText(backgroundEndsAt - now)} left`;
}

function toToggledKeys(keys: ReadonlySet<string>, key: string): ReadonlySet<string> {
  const toggled = new Set(keys);

  if (!toggled.delete(key)) {
    toggled.add(key);
  }

  return toggled;
}
