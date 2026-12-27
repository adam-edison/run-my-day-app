import { View } from 'react-native';

import { SelectionBar } from '../../form/components/SelectionBar.component';
import { SortableEntryList } from '../../form/components/SortableEntryList.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { EntryListProps } from '../routine.domain';
import { toEntriesLength } from '../routine.messages';
import { EntryRow } from './EntryRow.component';

export function EntryList({
  undoControls,
  entries,
  canEdit,
  entryMode,
  selectedKeys,
  entryActions,
}: EntryListProps) {
  const styles = useStyles();
  const isSelecting = entryMode === 'selecting';
  const canEditEntries = canEdit && !isSelecting;
  useScreenTools(
    isSelecting ? (
      <SelectionBar
        label="Selected tasks and routines"
        removeLabel="Remove from routine"
        undoControls={undoControls}
        selectedCount={selectedKeys.length}
        entryCount={entries.length}
        canEdit={canEdit}
        entryActions={entryActions}
      />
    ) : null
  );

  return (
    <View>
      <SectionHeader title="Tasks and routines" detail={toEntriesLength(entries)} />
      {entries.length === 0 ? (
        <ThemedText variant="muted" style={styles.empty}>
          No tasks or routines yet.
        </ThemedText>
      ) : (
        <SortableEntryList
          label="Tasks and routines in this routine"
          entries={entries}
          canSort={canEdit}
          entryActions={entryActions}
          renderEntry={(entry, index) => (
            <EntryRow
              entry={entry}
              index={index}
              canEdit={canEditEntries}
              isSelected={selectedKeys.includes(entry.key)}
              onMoveEntry={entryActions.moveEntry}
              onToggleSelected={isSelecting ? entryActions.toggleEntry : null}
            />
          )}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  empty: { paddingVertical: 18, paddingHorizontal: cardPadding, fontSize: 14 },
}));
