import { type CalendarScreenState, hasConnection } from '@run-my-day/core/calendar-screen';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { toMissingSettingsText } from '../calendar.messages';
import { useCalendarScreen } from '../hooks/use-calendar-screen.hook';
import { CalendarLine } from './CalendarLine.component';
import { CalendarNotices } from './CalendarNotices.component';
import { ConnectionRows } from './ConnectionRows.component';
import { ConnectRow } from './ConnectRow.component';
import { ReadAheadField } from './ReadAheadField.component';

const busyTexts: Partial<Record<CalendarScreenState['phase'], string>> = {
  reloading: 'Loading your Google calendars…',
  connecting: 'Opening Google…',
  disconnecting: 'Disconnecting…',
  choosing: 'Saving…',
};

export function CalendarScreen() {
  const { state, retryLoad, connect, disconnect, toggleBlocksCalendar, ...readAhead } =
    useCalendarScreen();
  const { phase, status, blocksCalendarIds, message, readAheadDraft } = state;

  useScreenTitleNote({ text: 'Settings', place: 'above' });

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your calendar connection…" />;
  }

  if (phase === 'loadFailed' || status === null) {
    return (
      <PageMessage
        kind="failed"
        message="Your calendar connection could not be loaded."
        onRetry={retryLoad}
      />
    );
  }

  const busyText = busyTexts[phase];
  const isBusy = busyText !== undefined;
  const isSavingReadAhead = phase === 'savingReadAhead';

  return (
    <>
      <CalendarNotices
        status={status}
        message={message}
        isBusy={isBusy}
        onConnect={connect}
        onRetry={retryLoad}
      />
      {status.state === 'notConfigured' && (
        <CalendarLine text={toMissingSettingsText(status.missingSettings)} />
      )}
      {status.state === 'notConnected' && (
        <>
          <CalendarLine text="Google Calendar is not connected." />
          <ConnectRow isBusy={isBusy} onConnect={connect} />
        </>
      )}
      {hasConnection(status) && (
        <>
          <ConnectionRows
            status={status}
            blocksCalendarIds={blocksCalendarIds}
            message={message}
            isBusy={isBusy}
            isChoosing={phase === 'choosing'}
            onToggleBlocksCalendar={toggleBlocksCalendar}
            onDisconnect={disconnect}
          />
          <ReadAheadField
            daysAhead={status.daysAhead}
            draft={readAheadDraft}
            isOpen={phase === 'editingReadAhead' || isSavingReadAhead}
            isSaving={isSavingReadAhead}
            disabled={isBusy}
            onOpen={readAhead.openReadAhead}
            onChange={readAhead.changeReadAhead}
            onClose={readAhead.closeReadAhead}
            onSave={readAhead.saveReadAhead}
          />
        </>
      )}
      {isBusy && <PageNote isLive>{busyText}</PageNote>}
    </>
  );
}
