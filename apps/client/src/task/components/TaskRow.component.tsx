import { type TaskPriority, taskStatusLabels, toShareDone } from '@run-my-day/core/task';
import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { TASK_ROW_HEIGHT, type TaskRowProps, taskRowTitleHeight } from '../task-row.domain';
import { PRIORITY_MARKS } from '../task.messages';
import { TaskRowDetails } from './TaskRowDetails.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function TaskRow({ task, leading, isLinkDisabled }: TaskRowProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      {leading}
      <RowLink
        pathname="/tasks/[id]"
        id={task.id}
        label={toRowLabel(task.title, task.priority)}
        isDisabled={isLinkDisabled}
        style={styles.content}
      >
        <View role="img" aria-label={taskStatusLabels[task.status]} style={styles.status}>
          <TaskStatusIcon status={task.status} shareDone={toShareDone(task.steps)} />
        </View>
        <TaskRowDetails task={task} />
      </RowLink>
    </View>
  );
}

function toRowLabel(title: string, priority: TaskPriority): string {
  return priority === 'none' ? title : `${title}, ${PRIORITY_MARKS[priority].spoken}`;
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'stretch', height: TASK_ROW_HEIGHT },
  content: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingRight: cardPadding,
  },
  status: { height: taskRowTitleHeight, justifyContent: 'center' },
}));
