import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TaskItemsProps } from '../task.domain';

export function TaskItems({ tasks }: TaskItemsProps) {
  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem">
          <Link href={{ pathname: '/tasks/[id]', params: { id: task.id } }} role="link">
            {task.title}
          </Link>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
});
