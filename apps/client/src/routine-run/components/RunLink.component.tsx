import { toRunBarStep } from '@run-my-day/core/routine-run';
import { Link } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import type { RunLinkProps } from '../routine-run.domain';
import { toRunPath } from '../run-paths';

export function RunLink({ state, now, style, children }: RunLinkProps) {
  const { source, name } = state;
  const { stepTitle, time } = toRunBarStep(state, now);

  return (
    <Link href={toRunPath(source)} asChild>
      <Pressable
        aria-label={`Open the run of ${name}, ${stepTitle}, ${time.label}`}
        style={StyleSheet.flatten(style)}
      >
        {children(stepTitle, time)}
      </Pressable>
    </Link>
  );
}
