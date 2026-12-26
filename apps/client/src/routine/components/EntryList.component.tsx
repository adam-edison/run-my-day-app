import { useContext } from 'react';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { cardPadding } from '../../layout/layout.domain';
import { PageScrollContext } from '../../layout/page-scroll.context';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { EntryItem, EntryListProps } from '../routine.domain';
import { toEntriesLength } from '../routine.messages';
import { EntryRow } from './EntryRow.component';
import { EntrySelectionBar } from './EntrySelectionBar.component';

export function EntryList({
  undoControls,
  entries,
  canEdit,
  entryMode,
  selectedKeys,
  entryActions,
}: EntryListProps) {
  const styles = useStyles();
  const pageScroll = useContext(PageScrollContext);
  const isSelecting = entryMode === 'selecting';
  const canEditEntries = canEdit && !isSelecting;
  useScreenTools(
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
        <View role="list" aria-label="Tasks and routines in this routine">
          <Sortable.Grid
            activeItemScale={1}
            columns={1}
            data={entries}
            keyExtractor={(item: EntryItem) => item.entry.key}
            customHandle
            scrollableRef={pageScroll}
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
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  empty: { paddingVertical: 18, paddingHorizontal: cardPadding, fontSize: 14 },
}));
