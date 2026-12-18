import { toTaskEstimateText } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { TaskRow } from './TaskRow.component';

export function TaskItems({ tasks }: TaskItemsProps) {
  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem">
          <TaskRow task={task} caption={toTaskEstimateText(task.steps, task.groups)} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
});
