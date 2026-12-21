import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { TaskRowProps } from '../task.domain';
import { DueLine } from './DueLine.component';
import { PriorityMark } from './PriorityMark.component';

export function TaskRowSecondLine({ task }: Pick<TaskRowProps, 'task'>) {
  if (task.dueText === null && task.priority === 'none') {
    return null;
  }

  return (
    <View style={styles.line}>
      {task.dueText !== null && (
        <DueLine
          dueText={task.dueText}
          isOverdue={task.dueStatus === 'overdue'}
          repeatText={task.repeatText}
          lastDoneText={task.lastDoneText}
        />
      )}
      {task.priority !== 'none' && <PriorityMark priority={task.priority} />}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: 6,
  },
});
