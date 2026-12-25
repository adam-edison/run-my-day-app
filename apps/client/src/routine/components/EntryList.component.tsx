import { toRoutineSummaryText } from '@run-my-day/core/routine';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { RowList } from '../../layout/components/RowList.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { EntryItem, EntryListProps } from '../routine.domain';
import { EntryRow } from './EntryRow.component';
import { EntrySelectionBar } from './EntrySelectionBar.component';
import { RoutineEditorBar } from './RoutineEditorBar.component';

export function EntryList({
  undoControls,
  entries,
  entriesError,
  canEdit,
  entryMode,
  selectedKeys,
  entryActions,
}: EntryListProps) {
  const isSelecting = entryMode === 'selecting';
  const canEditEntries = canEdit && !isSelecting;
  useScreenFooter(
    isSelecting ? (
      <EntrySelectionBar
        undoControls={undoControls}
        selectedCount={selectedKeys.length}
        entryCount={entries.length}
        canEdit={canEdit}
        onSelectAll={entryActions.selectAll}
        onSelectNone={entryActions.selectNone}
        onRemove={entryActions.removeSelected}
        onDone={entryActions.stopSelecting}
      />
    ) : (
      <RoutineEditorBar
        undoControls={undoControls}
        canEdit={canEditEntries && entries.length > 0}
        onSelect={entryActions.startSelecting}
      />
    )
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Tasks and routines</ThemedText>
        <ThemedText variant="muted">{toRoutineSummaryText(entries)}</ThemedText>
      </View>
      {entries.length === 0 ? (
        <ThemedText variant="muted">No tasks or routines yet.</ThemedText>
      ) : (
        <RowList label="Tasks and routines in this routine">
          <Sortable.Grid
            columns={1}
            data={entries}
            keyExtractor={(item: EntryItem) => item.entry.key}
            customHandle
            dragActivationDelay={0}
            itemsLayoutTransitionMode="reorder"
            sortEnabled={canEdit}
            renderItem={({ item, index }) => (
              <EntryRow
                item={item}
                index={index}
                canEdit={canEditEntries}
                isSelected={selectedKeys.includes(item.entry.key)}
                onMoveEntry={entryActions.moveEntry}
                onToggleSelected={isSelecting ? entryActions.toggleEntry : null}
              />
            )}
            onDragEnd={({ key, toIndex }) => entryActions.moveEntry(key, toIndex)}
          />
        </RowList>
      )}
      <FormErrorMessage message={entriesError} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});
