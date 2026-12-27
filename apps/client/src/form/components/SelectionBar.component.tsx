import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { SelectionBarProps } from '../row-controls.domain';
import { LabeledIconButton } from './LabeledIconButton.component';
import { SelectAllToggle } from './SelectAllToggle.component';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function SelectionBar({
  label,
  removeLabel,
  undoControls,
  selectedCount,
  entryCount,
  canEdit,
  entryActions,
}: SelectionBarProps) {
  return (
    <View role="toolbar" aria-label={label} style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${selectedCount} selected`}
      </ThemedText>
      <View style={styles.actions}>
        <SelectAllToggle
          isAllSelected={entryCount > 0 && selectedCount === entryCount}
          canSelect={canEdit && entryCount > 0}
          onSelectAll={entryActions.selectAll}
          onSelectNone={entryActions.selectNone}
        />
        <LabeledIconButton
          label={removeLabel}
          shortLabel="Remove"
          icon={Trash2}
          disabled={!canEdit || selectedCount === 0}
          onPress={entryActions.removeSelected}
        />
        {undoControls !== null && <UndoRedoButtons {...undoControls} />}
        <LabeledIconButton
          label="Done"
          shortLabel="Done"
          icon={X}
          onPress={entryActions.stopSelecting}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: spacing.md },
  status: { paddingHorizontal: spacing.md },
  actions: { flexDirection: 'row' },
});
