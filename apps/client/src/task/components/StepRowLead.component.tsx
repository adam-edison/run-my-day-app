import { StyleSheet, View } from 'react-native';

import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import { stepRowHeight, type StepRowLeadProps } from '../step-list-row.domain';
import { toMoveHandlers } from '../step-move.helpers';

const height = stepRowHeight - 1;

export function StepRowLead({ rowKey, list, name }: StepRowLeadProps) {
  if (list.mode === 'selecting') {
    return (
      <View style={styles.tick}>
        <RowSelectToggle
          name={name}
          isSelected={list.selectedKeys.includes(rowKey)}
          height={height}
          onToggle={() => list.stepActions.toggleStep(rowKey)}
        />
      </View>
    );
  }

  if (list.mode === 'readOnly') {
    return <View style={styles.space} />;
  }

  const { onMoveUp, onMoveDown } = toMoveHandlers(list, rowKey);
  return (
    <RowDragHandle
      name={name}
      height={height}
      isDraggable={list.mode === 'editing'}
      onMove={offset => (offset < 0 ? onMoveUp?.() : onMoveDown?.())}
    />
  );
}

const styles = StyleSheet.create({
  tick: { paddingLeft: 5, paddingRight: 3 },
  space: { width: 10 },
});
