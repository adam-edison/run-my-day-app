import type { CalendarStatus, GoogleCalendarSetting } from '@run-my-day/core/calendar';
import type { CalendarMessage, CalendarScreenState } from '@run-my-day/core/calendar-screen';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useCalendarScreen } from '../hooks/use-calendar-screen.hook';

const messages: Record<CalendarMessage, string> = {
  denied: 'Google Calendar was not connected, because Google did not get your permission.',
  permissionMissing:
    'Google Calendar was not connected, because a permission was not allowed. ' +
    'Connect again and allow both permissions.',
  expired: 'The connection took too long or was not started here. Connect Google Calendar again.',
  failed: 'Google did not finish the connection. Try again.',
  connectFailed: 'Google Calendar could not be connected. Try again.',
  disconnectFailed: 'Google Calendar could not be disconnected. Try again.',
};

const busyTexts: Partial<Record<CalendarScreenState['phase'], string>> = {
  connecting: 'Opening Google…',
  disconnecting: 'Disconnecting…',
};

export function CalendarSettings() {
  const { state, retryLoad, connect, disconnect } = useCalendarScreen();
  const { phase, status, message } = state;

  if (phase === 'loading' || status === null) {
    return <CalendarCard phase={phase} retryLoad={retryLoad} />;
  }

  const busyText = busyTexts[phase];
  const isBusy = busyText !== undefined;
  const errorMessage = message === null ? null : messages[message];

  return (
    <CalendarCard phase={phase} retryLoad={retryLoad}>
      <ThemedText>{toStatusText(status)}</ThemedText>
      {status.state !== 'notConfigured' && (
        <View style={styles.actions}>
          <Button
            title={status.state === 'connected' ? 'Disconnect' : 'Connect Google Calendar'}
            variant={status.state === 'connected' ? 'secondary' : 'primary'}
            disabled={isBusy}
            aria-busy={isBusy}
            onPress={status.state === 'connected' ? disconnect : connect}
          />
        </View>
      )}
      {isBusy && (
        <ThemedText variant="muted" aria-live="polite">
          {busyText}
        </ThemedText>
      )}
      <FormErrorMessage message={errorMessage} />
    </CalendarCard>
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

function toStatusText(status: CalendarStatus): string {
  if (status.state === 'connected') {
    return 'Google Calendar is connected.';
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
});
