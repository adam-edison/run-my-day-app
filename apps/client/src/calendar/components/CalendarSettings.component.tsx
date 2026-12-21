import type { CalendarStatus, GoogleCalendarSetting } from '@run-my-day/core/calendar';
import type { CalendarMessage, CalendarScreenState } from '@run-my-day/core/calendar-screen';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useCalendarLastReadText } from '../hooks/use-calendar-last-read-text.hook';
import { useCalendarScreen } from '../hooks/use-calendar-screen.hook';
import { BlocksCalendarField } from './BlocksCalendarField.component';

const messages: Record<CalendarMessage, string> = {
  denied: 'Google Calendar was not connected, because you did not allow access.',
  permissionMissing:
    'Google Calendar was not connected, because a permission was not allowed. ' +
    'Connect again and allow Run My Day to see your calendars and their events.',
  expired:
    'The connection took too long or was started from another account. ' +
    'Connect Google Calendar again.',
  failed: 'Google did not finish the connection. Try again.',
  clientRefused:
    "Google Calendar was not connected, because Google does not accept this server's Google " +
    'client ID or secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.',
  connectFailed: 'Google Calendar could not be connected. Try again.',
  disconnectFailed: 'Google Calendar could not be disconnected. Try again.',
  chooseFailed: 'Your blocks calendar was not saved. Try again.',
  chosenCalendarMissing: 'That calendar is no longer in your Google calendars. Choose another.',
};

const busyTexts: Partial<Record<CalendarScreenState['phase'], string>> = {
  reloading: 'Loading your Google calendars…',
  connecting: 'Opening Google…',
  disconnecting: 'Disconnecting…',
  choosing: 'Saving…',
};

const disconnectedStates = new Set<CalendarStatus['state']>(['notConnected', 'reconnectNeeded']);

const choiceMessages = new Set<CalendarMessage>(['chooseFailed', 'chosenCalendarMissing']);

export function CalendarSettings() {
  const { state, retryLoad, connect, disconnect, chooseBlocksCalendar } = useCalendarScreen();
  const { phase, status, message } = state;

  if (phase === 'loading' || status === null) {
    return <CalendarCard phase={phase} retryLoad={retryLoad} />;
  }

  const busyText = busyTexts[phase];
  const isBusy = busyText !== undefined;
  const { fieldMessage, cardMessage } = toMessages(status, message);

  return (
    <CalendarCard phase={phase} retryLoad={retryLoad}>
      <ThemedText>{toStatusText(status)}</ThemedText>
      {status.state === 'connected' && (
        <BlocksCalendarField
          status={status}
          choiceMessage={fieldMessage}
          disabled={isBusy}
          onChoose={chooseBlocksCalendar}
        />
      )}
      {status.state === 'connected' && status.blocksCalendar !== null && (
        <LastReadLine lastReadAt={status.lastReadAt} />
      )}
      {status.state === 'calendarsUnavailable' && (
        <View style={styles.actions}>
          <FormErrorMessage message="Your Google calendars could not be loaded. Try again." />
          <Button title="Try again" disabled={isBusy} onPress={retryLoad} />
        </View>
      )}
      <ConnectionActions
        status={status}
        isBusy={isBusy}
        connect={connect}
        disconnect={disconnect}
      />
      {isBusy && (
        <ThemedText variant="muted" aria-live="polite">
          {busyText}
        </ThemedText>
      )}
      <FormErrorMessage message={cardMessage} />
    </CalendarCard>
  );
}

function LastReadLine({ lastReadAt }: { lastReadAt: string | null }) {
  const text = useCalendarLastReadText(lastReadAt);
  return (
    <ThemedText variant="muted" style={styles.lastRead}>
      {text}
    </ThemedText>
  );
}

function ConnectionActions({
  status,
  isBusy,
  connect,
  disconnect,
}: {
  status: CalendarStatus;
  isBusy: boolean;
  connect: () => void;
  disconnect: () => void;
}) {
  const isConnectShown = disconnectedStates.has(status.state);
  const isDisconnectShown = status.state !== 'notConfigured' && status.state !== 'notConnected';

  return (
    <>
      {isConnectShown && Platform.OS === 'web' && (
        <View style={styles.actions}>
          <Button
            title="Connect Google Calendar"
            disabled={isBusy}
            aria-busy={isBusy}
            onPress={connect}
          />
        </View>
      )}
      {isConnectShown && Platform.OS !== 'web' && (
        <ThemedText variant="muted">Connect Google Calendar from the web app.</ThemedText>
      )}
      {isDisconnectShown && (
        <View style={styles.actions}>
          <Button
            title="Disconnect Google Calendar"
            variant="secondary"
            disabled={isBusy}
            aria-busy={isBusy}
            onPress={disconnect}
          />
        </View>
      )}
    </>
  );
}

function CalendarCard({
  phase,
  retryLoad,
  children,
}: {
  phase: CalendarScreenState['phase'];
  retryLoad: () => void;
  children?: ReactNode;
}) {
  return (
    <Card role="region" aria-label="Calendar">
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Calendar
      </ThemedText>
      {phase === 'loading' && (
        <ThemedText aria-live="polite">Loading your calendar connection…</ThemedText>
      )}
      {phase === 'loadFailed' && (
        <View style={styles.actions}>
          <FormErrorMessage message="Your calendar connection could not be loaded." />
          <Button title="Try again" onPress={retryLoad} />
        </View>
      )}
      {children}
    </Card>
  );
}

function toMessages(status: CalendarStatus, message: CalendarMessage | null) {
  const text = message === null ? null : messages[message];
  const isFieldMessage =
    status.state === 'connected' && message !== null && choiceMessages.has(message);
  return { fieldMessage: isFieldMessage ? text : null, cardMessage: isFieldMessage ? null : text };
}

function toStatusText(status: CalendarStatus): string {
  if (status.state === 'connected' || status.state === 'calendarsUnavailable') {
    return 'Google Calendar is connected.';
  }

  if (status.state === 'clientRefused') {
    return (
      "Google does not accept this server's Google client ID or secret. " +
      'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.'
    );
  }

  if (status.state === 'reconnectNeeded') {
    return 'Google no longer accepts the connection. Connect Google Calendar again.';
  }

  if (status.state === 'notConnected') {
    return 'Google Calendar is not connected.';
  }

  const settingList = toListText(status.missingSettings);
  return `Google Calendar needs these server settings: ${settingList}.`;
}

function toListText(settings: GoogleCalendarSetting[]): string {
  if (settings.length <= 2) {
    return settings.join(' and ');
  }

  const last = settings.at(-1) ?? '';
  const others = settings.slice(0, -1).join(', ');
  return `${others}, and ${last}`;
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-start', gap: spacing.md },
  lastRead: { paddingLeft: 4, fontSize: 14.5 },
});
