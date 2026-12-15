import { toRoutineSummaryText } from '@run-my-day/core/routine';
import type { EntryDraft } from '@run-my-day/core/routine-editor';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { useScreenFooter } from '../../layout/hooks/use-screen-footer.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { EntryListProps } from '../routine.domain';
import { EntryRow } from './EntryRow.component';
import { EntrySelectionBar } from './EntrySelectionBar.component';
import { RoutineEditorBar } from './RoutineEditorBar.component';

export function EntryList({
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
        canEdit={canEditEntries && entries.length > 0}
        onSelect={entryActions.startSelecting}
      />
    )
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Tasks</ThemedText>
        <ThemedText variant="muted">{toRoutineSummaryText(entries)}</ThemedText>
      </View>
      {entries.length === 0 ? (
        <ThemedText variant="muted">No tasks yet.</ThemedText>
      ) : (
        <View role="list" aria-label="Tasks in this routine">
          <Sortable.Grid
            columns={1}
            rowGap={spacing.sm}
            data={entries}
            keyExtractor={(entry: EntryDraft) => entry.key}
            customHandle
            dragActivationDelay={0}
            sortEnabled={canEditEntries}
            renderItem={({ item, index }) => (
              <EntryRow
                entry={item}
                index={index}
                entryCount={entries.length}
                canEdit={canEditEntries}
                isSelected={selectedKeys.includes(item.key)}
                onMoveEntry={entryActions.moveEntry}
                onToggleSelected={isSelecting ? entryActions.toggleEntry : null}
              />
            )}
            onDragEnd={({ key, toIndex }) => entryActions.moveEntry(key, toIndex)}
          />
        </View>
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
