import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';

import { Button } from '../../form/components/Button.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskLoadFailureProps } from '../task.domain';

export function TaskLoadFailure({ onRetry }: TaskLoadFailureProps) {
  return (
    <View style={styles.failure}>
      <ThemedText role="alert">Your tasks could not be loaded.</ThemedText>
      <Button title="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  failure: { gap: spacing.sm },
});
