import Layers from 'lucide-react-native/icons/layers';
import Plus from 'lucide-react-native/icons/plus';
import ListPlus from 'lucide-react-native/icons/list-plus';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { SelectAndUndoButtons } from '../../form/components/SelectAndUndoButtons.component';
import { OutlineButton } from '../../outline/components/OutlineButton.component';
import type { TaskEditorBarProps } from '../step.domain';

export function TaskEditorBar({
  undoControls,
  canEdit,
  onAddStep,
  onAddGroup,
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
        label="Add group"
        shortLabel="Add group"
        icon={Layers}
        disabled={!canEdit}
        onPress={onAddGroup}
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
