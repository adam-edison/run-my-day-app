import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import { useHistoryScreen } from '../hooks/use-history-screen.hook';
import { HistoryEntryDialog } from './HistoryEntryDialog.component';
import { HistoryKindFilters } from './HistoryKindFilters.component';
import { HistoryList } from './HistoryList.component';
import { HistoryRangeTitle } from './HistoryRangeTitle.component';

export function HistoryScreen() {
  const history = useHistoryScreen();
  const { phase, items, filter, hasEvents } = history;

  if (phase === 'loadFailed') {
    return (
      <PageMessage
        kind="failed"
        message="Your history could not be loaded."
        onRetry={history.retry}
      />
    );
  }

  if (!hasEvents) {
    return phase === 'loading' ? (
      <PageMessage kind="loading" message="Loading your history…" />
    ) : (
      <PageMessage kind="empty" message="Nothing has happened yet." />
    );
  }

  return (
    <>
      <PageSearchLine label="Search history" search={filter.search} onSearch={history.search}>
        <HistoryRangeTitle range={filter.range} onChoose={history.chooseRange} />
      </PageSearchLine>
      <HistoryKindFilters kind={filter.kind} onChoose={history.chooseKind} />
      {items.length === 0 ? (
        <PageMessage kind="empty" message="Nothing matches the search and filters." />
      ) : (
        <HistoryList items={items} filter={filter} onOpenEntry={history.openEntry} />
      )}
      <HistoryEntryDialog
        entry={history.openedEntry}
        isOpen={history.isEntryOpen}
        onClose={history.closeEntry}
      />
    </>
  );
}
