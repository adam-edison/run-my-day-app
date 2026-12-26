import { useHistoryScreen } from '../hooks/use-history-screen.hook';
import { HistoryContents } from './HistoryContents.component';
import { HistoryEntryDialog } from './HistoryEntryDialog.component';

export function HistoryScreen() {
  const history = useHistoryScreen();

  return (
    <>
      <HistoryContents history={history} />
      <HistoryEntryDialog
        entry={history.openedEntry}
        isOpen={history.isEntryOpen}
        onClose={history.closeEntry}
      />
    </>
  );
}
