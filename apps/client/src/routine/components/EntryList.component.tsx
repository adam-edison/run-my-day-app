import type { EntryDraft } from '@run-my-day/core/routine-editor';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { EntryListProps, OpenChoice } from '../routine.domain';
import { toEntrySummaryText } from '../routine.messages';
import { ChoiceDialog } from './ChoiceDialog.component';
import { EntryLoopCountDialog } from './EntryLoopCountDialog.component';
import { EntryRow } from './EntryRow.component';

export function EntryList({
  entries,
  tasks,
  routines,
  canEdit,
  onAddEntry,
  onMoveEntry,
  onChangeEntryLoopCount,
  onRemoveEntry,
}: EntryListProps) {
  const [openChoice, setOpenChoice] = useState<OpenChoice>(null);
  const [loopEntryKey, setLoopEntryKey] = useState<string | null>(null);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Entries</ThemedText>
        <ThemedText variant="muted">{toEntrySummaryText(entries)}</ThemedText>
      </View>
      {entries.length === 0 && (
        <ThemedText variant="muted">No entries in this routine yet.</ThemedText>
      )}
      <View role="list" aria-label="Entries in this routine">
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
              onOpenLoopCount={setLoopEntryKey}
              onRemoveEntry={onRemoveEntry}
            />
          )}
          onDragEnd={({ key, toIndex }) => onMoveEntry(key, toIndex)}
        />
      </View>
      <View style={styles.actions}>
        <Button title="Add a task" disabled={!canEdit} onPress={() => setOpenChoice('task')} />
        <Button
          title="Include a routine"
          disabled={!canEdit}
          onPress={() => setOpenChoice('routine')}
        />
      </View>
      {openChoice === 'task' && (
        <ChoiceDialog
          title="Add a task"
          emptyMessage="You have no tasks yet. Add tasks on the task list first."
          listLabel="Your tasks"
          choices={tasks}
          toChoiceTitle={task => task.title}
          onChoose={task => {
            onAddEntry({ task });
            setOpenChoice(null);
          }}
          onClose={() => setOpenChoice(null)}
        />
      )}
      {openChoice === 'routine' && (
        <ChoiceDialog
          title="Include a routine"
          emptyMessage="You have no other routines yet. Add them on the routines list first."
          listLabel="Your routines"
          choices={routines}
          toChoiceTitle={routine => routine.name}
          onChoose={routine => {
            onAddEntry({ routine });
            setOpenChoice(null);
          }}
          onClose={() => setOpenChoice(null)}
        />
      )}
      {loopEntryKey !== null && (
        <EntryLoopCountDialog
          onChoose={loopCount => {
            onChangeEntryLoopCount(loopEntryKey, loopCount);
            setLoopEntryKey(null);
          }}
          onClose={() => setLoopEntryKey(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
