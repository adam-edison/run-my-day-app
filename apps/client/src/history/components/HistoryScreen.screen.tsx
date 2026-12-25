import { Card } from '../../layout/components/Card.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useHistoryScreen } from '../hooks/use-history-screen.hook';
import { HistoryDays } from './HistoryDays.component';
import { HistoryEntryDialog } from './HistoryEntryDialog.component';
import { HistoryFilters } from './HistoryFilters.component';

export function HistoryScreen() {
  const history = useHistoryScreen();
  const { phase, days, hasEvents } = history;

  return (
    <>
      <Card>
        <HistoryFilters
          filter={history.filter}
          onSearch={history.search}
          onChooseKind={history.chooseKind}
          onChooseRange={history.chooseRange}
        />
      </Card>
      {phase === 'loading' && <PageMessage kind="loading" message="Loading your history…" />}
      {phase === 'loadFailed' && (
        <PageMessage
          kind="failed"
          message="Your history could not be loaded."
          onRetry={history.retry}
        />
      )}
      {phase === 'ready' && !hasEvents && (
        <PageMessage kind="empty" message="Nothing has happened yet." />
      )}
      {phase === 'ready' && hasEvents && days.length === 0 && (
        <PageMessage kind="empty" message="Nothing matches the search and filters." />
      )}
      {phase === 'ready' && <HistoryDays days={days} onOpenEntry={history.openEntry} />}
      <HistoryEntryDialog
        entry={history.openedEntry}
        isOpen={history.isEntryOpen}
        onClose={history.closeEntry}
      />
    </>
  );
}
