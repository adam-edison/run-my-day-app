import { StyleSheet, Text, View } from 'react-native';

import { SubmitButton } from '../../form/components/SubmitButton.component';
import type { TaskListProps } from '../task.domain';

export function TaskList({ tasks, isLoading, loadFailed, onRetry }: TaskListProps) {
  return (
    <View style={styles.list}>
      {isLoading && <Text aria-live="polite">Loading your tasks…</Text>}
      {loadFailed && (
        <>
          <Text role="alert">Your tasks could not be loaded.</Text>
          <SubmitButton
            title="Try again"
            busyTitle="Loading your tasks…"
            isBusy={false}
            onPress={onRetry}
          />
        </>
      )}
      {!isLoading && !loadFailed && tasks.length === 0 && (
        <Text aria-live="polite">No tasks yet.</Text>
      )}
      {tasks.length > 0 && (
        <View role="list" aria-label="Tasks" style={styles.list}>
          {tasks.map(task => (
            <View key={task.id} accessible role="listitem">
              <Text>{task.title}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
});
