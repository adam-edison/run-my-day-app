import ListFilter from 'lucide-react-native/icons/list-filter';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Pressable } from 'react-native';

import { EntryRowContents } from '../../form/components/EntryRowContents.component';
import { SortableEntryRow } from '../../form/components/SortableEntryRow.component';
import { entryRowContentsStyle } from '../../form/row-controls.domain';
import { rowMinHeight } from '../../theme/theme.domain';
import type { BlockEntryItemProps } from '../block.domain';

const icons = { routine: RefreshCw, view: ListFilter };

export function BlockEntryItem({ row, index, canEdit, onMove, onOpen }: BlockEntryItemProps) {
  const { key, kind, name, text } = row;

  return (
    <SortableEntryRow
      name={name}
      index={index}
      height={rowMinHeight}
      canEdit={canEdit}
      isSelected={false}
      onMove={toIndex => onMove(key, toIndex)}
      onToggle={null}
    >
      <Pressable
        role="button"
        aria-label={text === '' ? name : `${name}, ${text}`}
        aria-haspopup="dialog"
        disabled={!canEdit}
        style={entryRowContentsStyle}
        onPress={() => onOpen(key)}
      >
        <EntryRowContents icon={icons[kind]} name={name} text={text} />
      </Pressable>
    </SortableEntryRow>
  );
}
