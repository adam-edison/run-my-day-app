import { StyleSheet, Text, View } from 'react-native';

import { SubmitButton } from '../form/SubmitButton.component';
import type { TaskListProps } from './task.domain';

export function TaskList({ state, onRetry }: TaskListProps) {
  if (state.phase === 'loading') {
    return <Text aria-live="polite">Loading your tasks…</Text>;
  }

  if (state.phase === 'loadFailed') {
    return (
      <View style={styles.list}>
        <Text role="alert">Your tasks could not be loaded.</Text>
        <SubmitButton
          title="Try again"
          busyTitle="Loading your tasks…"
          isBusy={false}
          onPress={onRetry}
        />
      </View>
    );
  }

  if (state.tasks.length === 0) {
    return <Text aria-live="polite">No tasks yet.</Text>;
  }

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {state.tasks.map(task => (
        <Text key={task.id} role="listitem">
          {task.title}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
});
