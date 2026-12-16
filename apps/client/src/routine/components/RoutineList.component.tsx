import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RoutineListProps } from '../routine.domain';
import { RoutineItems } from './RoutineItems.component';

export function RoutineList({ view, routines, onRetry }: RoutineListProps) {
  if (view === 'loading') {
    return <ThemedText aria-live="polite">Loading your routines…</ThemedText>;
  }

  if (view === 'loadFailed') {
    return (
      <View style={styles.failure}>
        <ThemedText role="alert">Your routines could not be loaded.</ThemedText>
        <Button title="Try again" onPress={onRetry} />
      </View>
    );
  }

  if (view === 'empty') {
    return <ThemedText aria-live="polite">No routines yet.</ThemedText>;
  }

  return <RoutineItems routines={routines} />;
}

const styles = StyleSheet.create({
  failure: { gap: spacing.sm },
});
