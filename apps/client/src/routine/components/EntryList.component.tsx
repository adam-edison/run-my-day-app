import type { EntryDraft } from '@run-my-day/core/routine-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { EntryListProps } from '../routine.domain';
import { toEntrySummaryText } from '../routine.messages';
import { EntryRow } from './EntryRow.component';
import { TaskChoiceDialog } from './TaskChoiceDialog.component';

export function EntryList({
  entries,
  tasks,
  canEdit,
  onAddEntry,
  onMoveEntry,
  onRemoveEntry,
}: EntryListProps) {
  const [isChoosingTask, setChoosingTask] = useState(false);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Tasks</ThemedText>
        <ThemedText variant="muted">{toEntrySummaryText(entries)}</ThemedText>
      </View>
      {entries.length === 0 && (
        <ThemedText variant="muted">No tasks in this routine yet.</ThemedText>
      )}
      <View role="list" aria-label="Tasks in this routine">
        <Sortable.Grid
          columns={1}
          rowGap={spacing.sm}
          data={entries}
          keyExtractor={(entry: EntryDraft) => entry.key}
          customHandle
          dragActivationDelay={0}
          sortEnabled={canEdit}
          renderItem={({ item, index }) => (
            <EntryRow
              entry={item}
              index={index}
              entryCount={entries.length}
              canEdit={canEdit}
              onMoveEntry={onMoveEntry}
              onRemoveEntry={onRemoveEntry}
            />
          )}
          onDragEnd={({ key, toIndex }) => onMoveEntry(key, toIndex)}
        />
      </View>
      <Button title="Add a task" disabled={!canEdit} onPress={() => setChoosingTask(true)} />
      {isChoosingTask && (
        <TaskChoiceDialog
          tasks={tasks}
          onChoose={task => {
            onAddEntry(task);
            setChoosingTask(false);
          }}
          onClose={() => setChoosingTask(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
});
