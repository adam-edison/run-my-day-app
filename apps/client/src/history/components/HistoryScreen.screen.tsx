import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useHistoryScreen } from '../hooks/use-history-screen.hook';
import { HistoryDays } from './HistoryDays.component';
import { HistoryEntryDialog } from './HistoryEntryDialog.component';
import { HistoryFilters } from './HistoryFilters.component';

export function HistoryScreen() {
  const history = useHistoryScreen();
  const { phase, days, hasEvents } = history;

  return (
    <Card>
      <HistoryFilters
        filter={history.filter}
        onSearch={history.search}
        onChooseKind={history.chooseKind}
        onChooseRange={history.chooseRange}
      />
      {phase === 'loading' && <ThemedText aria-live="polite">Loading your history…</ThemedText>}
      {phase === 'loadFailed' && (
        <View style={styles.failure}>
          <ThemedText role="alert">Your history could not be loaded.</ThemedText>
          <Button title="Try again" onPress={history.retry} />
        </View>
      )}
      {phase === 'ready' && !hasEvents && (
        <ThemedText aria-live="polite">Nothing has happened yet.</ThemedText>
      )}
      {phase === 'ready' && hasEvents && days.length === 0 && (
        <ThemedText aria-live="polite">Nothing matches the search and filters.</ThemedText>
      )}
      {phase === 'ready' && <HistoryDays days={days} onOpenEntry={history.openEntry} />}
      <HistoryEntryDialog
        entry={history.openedEntry}
        isOpen={history.isEntryOpen}
        onClose={history.closeEntry}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  failure: { gap: spacing.sm },
});
