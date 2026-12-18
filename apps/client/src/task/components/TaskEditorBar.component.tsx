import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { SelectAndUndoButtons } from '../../form/components/SelectAndUndoButtons.component';
import { OutlineButton } from '../../outline/components/OutlineButton.component';
import type { TaskEditorBarProps } from '../task.domain';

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
      <SelectAndUndoButtons
        selectLabel="Select steps"
        canSelect={canEdit}
        onSelect={onSelect}
        undoControls={undoControls}
      />
      <OutlineButton />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
});
