import type { HistoryListItem } from '@run-my-day/core/history-screen';

import { PageList } from '../../navigation/components/PageList.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { pageListHeaderHeight } from '../../navigation/page-list.domain';
import { rowMinHeight } from '../../theme/theme.domain';
import type { HistoryListProps } from '../history.domain';
import { HistoryRow } from './HistoryRow.component';

export function HistoryList({ items, filter, onOpenEntry }: HistoryListProps) {
  return (
    <PageList
      label="History"
      itemHeight={toItemHeight}
      data={items}
      isSticky={isDay}
      scrollResetKey={[filter.range, filter.kind, filter.search].join(' ')}
      keyExtractor={item => item.id}
      renderItem={item =>
        item.type === 'day' ? (
          <PageListHeader label={item.label} />
        ) : (
          <HistoryRow entry={item.entry} isStriped={item.isStriped} onOpen={onOpenEntry} />
        )
      }
    />
  );
}

function toItemHeight(item: HistoryListItem): number {
  return isDay(item) ? pageListHeaderHeight : rowMinHeight;
}

function isDay(item: HistoryListItem): boolean {
  return item.type === 'day';
}
