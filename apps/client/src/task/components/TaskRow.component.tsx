import { type TaskPriority, taskStatusLabels } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { TASK_ROW_HEIGHT, type TaskRowProps, taskRowTitleHeight } from '../task-row.domain';
import { PRIORITY_MARKS } from '../task.messages';
import { TaskRowDetails } from './TaskRowDetails.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function TaskRow({ task, leading, isLinkDisabled = false }: TaskRowProps) {
  const styles = useStyles();
  const hasLeading = leading !== undefined;
  const contentStyle = StyleSheet.flatten([
    styles.content,
    hasLeading ? styles.contentAfterLeading : styles.frame,
  ]);
  const content = (
    <>
      <View role="img" aria-label={taskStatusLabels[task.status]} style={styles.status}>
        <TaskStatusIcon status={task.status} />
      </View>
      <TaskRowDetails task={task} />
    </>
  );
  const label = toRowLabel(task.title, task.priority);
  const link = (
    <RowLink
      pathname="/tasks/[id]"
      id={task.id}
      label={label}
      isDisabled={isLinkDisabled}
      style={contentStyle}
    >
      {content}
    </RowLink>
  );

  if (!hasLeading) {
    return link;
  }

  return (
    <View style={StyleSheet.flatten([styles.frame, styles.framedRow])}>
      {leading}
      {link}
    </View>
  );
}

function toRowLabel(title: string, priority: TaskPriority): string {
  return priority === 'none' ? title : `${title}, ${PRIORITY_MARKS[priority].spoken}`;
}

const useStyles = themedStyles(colors => ({
  frame: {
    height: TASK_ROW_HEIGHT,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  framedRow: { flexDirection: 'row', alignItems: 'stretch' },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  contentAfterLeading: { flex: 1, minWidth: 0, paddingLeft: 0 },
  status: { height: taskRowTitleHeight, justifyContent: 'center' },
}));
