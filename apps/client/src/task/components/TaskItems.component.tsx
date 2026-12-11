import { StyleSheet, Text, View } from 'react-native';

import type { TaskItemsProps } from '../task.domain';

export function TaskItems({ tasks }: TaskItemsProps) {
  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} accessible role="listitem">
          <Text>{task.title}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
});
