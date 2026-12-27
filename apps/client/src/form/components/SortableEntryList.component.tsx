import { useContext } from 'react';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PageScrollContext } from '../../layout/page-scroll.context';
import type { SortableEntry, SortableEntryListProps } from '../row-controls.domain';

export function SortableEntryList<Entry extends SortableEntry>({
  label,
  entries,
  canSort,
  entryActions,
  renderEntry,
}: SortableEntryListProps<Entry>) {
  const pageScroll = useContext(PageScrollContext);

  return (
    <View role="list" aria-label={label}>
      <Sortable.Grid
        activeItemScale={1}
        columns={1}
        data={entries}
        keyExtractor={(entry: Entry) => entry.key}
        customHandle
        scrollableRef={pageScroll}
        dragActivationDelay={0}
        dragActivationFailOffset={Infinity}
        itemsLayoutTransitionMode="reorder"
        sortEnabled={canSort}
        renderItem={({ item, index }) => renderEntry(item, index)}
        onDragStart={entryActions.startDrag}
        onDragEnd={({ key, toIndex }) => entryActions.endDrag(key, toIndex)}
      />
    </View>
  );
}
