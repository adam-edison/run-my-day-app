import { Pressable, StyleSheet } from 'react-native';

import type { StepRowLeadProps } from '../step-list-row.domain';

export function StepRowPressArea({ rowKey, list, name, isDone }: StepRowLeadProps) {
  if (list.mode === 'editing' || (list.mode === 'readOnly' && isDone)) {
    return (
      <Pressable
        role="button"
        aria-label={`Settings of ${name}`}
        style={StyleSheet.absoluteFill}
        onPress={() => list.onOpenItem(rowKey)}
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
