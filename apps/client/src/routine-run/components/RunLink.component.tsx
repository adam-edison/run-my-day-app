import { toRunBarTime } from '@run-my-day/core/routine-run';
import { Link } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import type { RunLinkProps } from '../routine-run.domain';

export function RunLink({ state, now, style, children }: RunLinkProps) {
  const { routineId, routineName, steps, currentIndex } = state;
  const stepTitle = steps[currentIndex]?.stepTitle ?? '';
  const time = toRunBarTime(state, now);

  return (
    <Link href={{ pathname: '/routines/[id]/run', params: { id: routineId } }} asChild>
      <Pressable
        aria-label={`Open the run of ${routineName}, ${stepTitle}, ${time.label}`}
        style={StyleSheet.flatten(style)}
      >
        {children(stepTitle, time)}
      </Pressable>
    </Link>
  );
}
