import { StyleSheet, View } from 'react-native';

import { SelectAndUndoButtons } from '../../form/components/SelectAndUndoButtons.component';
import type { RoutineEditorBarProps } from '../routine.domain';

export function RoutineEditorBar({ undoControls, canEdit, onSelect }: RoutineEditorBarProps) {
  return (
    <View role="toolbar" aria-label="Routine actions" style={styles.bar}>
      <SelectAndUndoButtons
        selectLabel="Select tasks and routines"
        canSelect={canEdit}
        onSelect={onSelect}
        undoControls={undoControls}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
});
