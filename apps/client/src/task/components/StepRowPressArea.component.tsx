import { Pressable, StyleSheet } from 'react-native';

import type { StepRowPressAreaProps } from '../step-list-row.domain';

export function StepRowPressArea({ rowKey, list, name, isDone, isOpen }: StepRowPressAreaProps) {
  if (list.mode === 'editing' && !isDone) {
    return (
      <Pressable
        role="button"
        aria-label={`Settings of ${name}`}
        aria-expanded={isOpen}
        style={StyleSheet.absoluteFill}
        onPress={() => list.onToggleRow(rowKey)}
      />
    );
  }

  if (list.mode === 'selecting') {
    return (
      <Pressable
        aria-hidden
        tabIndex={-1}
        style={StyleSheet.absoluteFill}
        onPress={() => list.stepActions.toggleStep(rowKey)}
      />
    );
  }

  return null;
}
