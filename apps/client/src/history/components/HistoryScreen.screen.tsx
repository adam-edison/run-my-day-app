import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useHistoryScreen } from '../hooks/use-history-screen.hook';
import { HistoryDays } from './HistoryDays.component';

export function HistoryScreen() {
  const { phase, days, retry } = useHistoryScreen();

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        History
      </ThemedText>
      {phase === 'loading' && <ThemedText aria-live="polite">Loading your history…</ThemedText>}
      {phase === 'loadFailed' && (
        <View style={styles.failure}>
          <ThemedText role="alert">Your history could not be loaded.</ThemedText>
          <Button title="Try again" onPress={retry} />
        </View>
      )}
      {phase === 'ready' && days.length === 0 && (
        <ThemedText aria-live="polite">Nothing has happened yet.</ThemedText>
      )}
      {phase === 'ready' && <HistoryDays days={days} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  failure: { gap: spacing.sm },
});
