import type { HistoryListItem } from '@run-my-day/core/history-screen';

import { PageList } from '../../navigation/components/PageList.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { pageListHeaderHeight } from '../../navigation/page-list.domain';
import { rowMinHeight } from '../../theme/theme.domain';
import { type HistoryListProps, partRowHeight } from '../history.domain';
import { HistoryPartRow } from './HistoryPartRow.component';
import { HistoryRow } from './HistoryRow.component';

export function HistoryList({ items, filter, onOpenEntry, onPressRow }: HistoryListProps) {
  return (
    <PageList
      label="History"
      itemHeight={toItemHeight}
      data={items}
      isSticky={isDay}
      scrollResetKey={[filter.range, filter.search].join(' ')}
      keyExtractor={item => item.id}
      renderItem={item => {
        if (item.type === 'day') {
          return <PageListHeader label={item.label} />;
        }

        if (item.type === 'entry') {
          return <HistoryRow row={item.entry} isStriped={item.isStriped} onPress={onOpenEntry} />;
        }

        const { isOpen, isStriped } = item;
        return item.type === 'run' ? (
          <HistoryRow row={item.run} isOpen={isOpen} isStriped={isStriped} onPress={onPressRow} />
        ) : (
          <HistoryPartRow
            part={item.part}
            depth={item.depth}
            isOpen={isOpen}
            isStriped={isStriped}
            onOpenEntry={onOpenEntry}
            onPressRow={onPressRow}
          />
        );
      }}
    />
  );
}

function toItemHeight(item: HistoryListItem): number {
  if (isDay(item)) {
    return pageListHeaderHeight;
  }

  return item.type === 'part' ? partRowHeight : rowMinHeight;
}

function isDay(item: HistoryListItem): boolean {
  return item.type === 'day';
}
