import Plus from 'lucide-react-native/icons/plus';
import ListPlus from 'lucide-react-native/icons/list-plus';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { SelectAndUndoButtons } from '../../form/components/SelectAndUndoButtons.component';
import { OutlineButton } from '../../outline/components/OutlineButton.component';
import type { TaskEditorBarProps } from '../task.domain';

export function TaskEditorBar({
  undoControls,
  canEdit,
  onAddStep,
  onInsert,
  onSelect,
}: TaskEditorBarProps) {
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
        label="Insert step"
        shortLabel="Insert"
        icon={ListPlus}
        disabled={!canEdit}
        onPress={onInsert}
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
