import ListChecks from 'lucide-react-native/icons/list-checks';
import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import type { TaskEditorBarProps } from '../task.domain';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function TaskEditorBar({ undoControls, canEdit, onAddStep, onSelect }: TaskEditorBarProps) {
  return (
    <View role="toolbar" aria-label="Task actions" style={styles.bar}>
      <LabeledIconButton
        label="Add step"
        shortLabel="Add"
        icon={Plus}
        disabled={!canEdit}
        onPress={onAddStep}
      />
      <LabeledIconButton
        label="Select steps"
        shortLabel="Select"
        icon={ListChecks}
        disabled={!canEdit}
        onPress={onSelect}
      />
      <UndoRedoButtons {...undoControls} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
});
