import { type TaskPriority, taskStatusLabels } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { TaskRowProps } from '../task.domain';
import { PRIORITY_MARKS } from '../task.messages';
import { DueLine } from './DueLine.component';
import { PriorityMark } from './PriorityMark.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

const rowBorderWidth = 1;
const overdueEdgeWidth = 4;

export function TaskRow({
  task,
  caption,
  leading,
  trailing,
  isLinkDisabled = false,
}: TaskRowProps) {
  const styles = useStyles();
  const isOverdue = task.dueStatus === 'overdue';
  const frame = StyleSheet.flatten([styles.frame, isOverdue && styles.overdueFrame]);
  const hasLeading = leading !== undefined;
  const isFramed = hasLeading || trailing !== undefined;
  const contentStyle = StyleSheet.flatten([
    styles.content,
    isFramed ? styles.framedContent : frame,
    hasLeading && styles.contentAfterLeading,
    !hasLeading && isOverdue && styles.overdueContent,
  ]);
  const content = (
    <>
      <View role="img" aria-label={taskStatusLabels[task.status]}>
        <TaskStatusIcon status={task.status} />
      </View>
      <View style={styles.details}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {task.title}
        </ThemedText>
        <View style={styles.secondLine}>
          {task.dueText !== null && (
            <DueLine
              dueText={task.dueText}
              isOverdue={isOverdue}
              repeatText={task.repeatText}
              lastDoneText={task.lastDoneText}
            />
          )}
          <PriorityMark priority={task.priority} />
        </View>
      </View>
      <ThemedText variant="muted" style={styles.caption}>
        {caption}
      </ThemedText>
    </>
  );
  const label = toRowLabel(task.title, task.priority);
  const link = (
    <RowLink
      href={{ pathname: '/tasks/[id]', params: { id: task.id } }}
      label={label}
      isDisabled={isLinkDisabled}
      style={contentStyle}
    >
      {content}
    </RowLink>
  );

  if (!isFramed) {
    return link;
  }

  return (
    <View style={StyleSheet.flatten([frame, styles.framedRow])}>
      {leading}
      {link}
      {trailing}
    </View>
  );
}

function toRowLabel(title: string, priority: TaskPriority): string {
  return priority === 'none' ? title : `${title}, ${PRIORITY_MARKS[priority].spoken}`;
}

const useStyles = themedStyles(colors => ({
  frame: {
    minHeight: rowMinHeight,
    borderWidth: rowBorderWidth,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  overdueFrame: {
    borderLeftWidth: overdueEdgeWidth,
    borderLeftColor: colors.destructive,
  },
  framedRow: { flexDirection: 'row', alignItems: 'stretch' },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.lg,
  },
  framedContent: { flex: 1, minWidth: 0 },
  contentAfterLeading: { paddingLeft: 0 },
  overdueContent: { paddingLeft: spacing.lg - overdueEdgeWidth + rowBorderWidth },
  details: { flex: 1 },
  secondLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: 6,
  },
  title: {
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  caption: { fontSize: fontSize.caption },
}));
