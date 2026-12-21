import Trash2 from 'lucide-react-native/icons/trash-2';
import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { SelectAllToggle } from '../../form/components/SelectAllToggle.component';
import { UndoRedoButtons } from '../../form/components/UndoRedoButtons.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { EntrySelectionBarProps } from '../routine.domain';

export function EntrySelectionBar({
  undoControls,
  selectedCount,
  entryCount,
  canEdit,
  onSelectAll,
  onSelectNone,
  onRemove,
  onDone,
}: EntrySelectionBarProps) {
  return (
    <View role="toolbar" aria-label="Selected tasks and routines" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        {`${selectedCount} selected`}
      </ThemedText>
      <View style={styles.actions}>
        <SelectAllToggle
          isAllSelected={entryCount > 0 && selectedCount === entryCount}
          canSelect={canEdit && entryCount > 0}
          onSelectAll={onSelectAll}
          onSelectNone={onSelectNone}
        />
        <LabeledIconButton
          label="Remove from routine"
          shortLabel="Remove"
          icon={Trash2}
          disabled={!canEdit || selectedCount === 0}
          onPress={onRemove}
        />
        <UndoRedoButtons {...undoControls} />
        <LabeledIconButton label="Done" shortLabel="Done" icon={X} onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: spacing.md },
  status: { paddingHorizontal: spacing.md },
  actions: { flexDirection: 'row' },
});
