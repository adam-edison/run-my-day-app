import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import type { TaskLoadFailureProps } from '../task.domain';

export function TaskLoadFailure({ onRetry }: TaskLoadFailureProps) {
  return (
    <View style={styles.failure}>
      <Text role="alert">Your tasks could not be loaded.</Text>
      <Button title="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  failure: { gap: 8 },
});
