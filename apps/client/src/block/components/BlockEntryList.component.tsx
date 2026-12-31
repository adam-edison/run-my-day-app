import { toCountText } from '@run-my-day/core/task';
import { View } from 'react-native';

import { AddRowButton } from '../../form/components/AddRowButton.component';
import { SortableEntryList } from '../../form/components/SortableEntryList.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import type { BlockEntryListProps } from '../block.domain';
import { BlockEntryItem } from './BlockEntryItem.component';

export function BlockEntryList({
  rows,
  canEdit,
  isArchived,
  isAdding,
  entryActions,
  onOpenEntry,
  onOpenAdd,
}: BlockEntryListProps) {
  return (
    <View>
      <SectionHeader title="In this block" detail={toCountText(rows.length, 'item')} />
      {rows.length === 0 ? (
        <PageNote>Nothing in this block yet.</PageNote>
      ) : (
        <SortableEntryList
          label="In this block"
          entries={rows}
          canSort={canEdit}
          entryActions={entryActions}
          renderEntry={(row, index) => (
            <BlockEntryItem
              row={row}
              index={index}
              canEdit={canEdit}
              onMove={entryActions.moveEntry}
              onOpen={onOpenEntry}
            />
          )}
        />
      )}
      {!isArchived && (
        <AddRowButton
          label="Add a routine or a view"
          isOpen={isAdding}
          canAdd={canEdit}
          onPress={onOpenAdd}
        />
      )}
    </View>
  );
}
