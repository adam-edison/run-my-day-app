import {
  type TaskPriority,
  taskStatusLabels,
  toStepCountText,
  toTaskEstimateText,
} from '@run-my-day/core/task';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { PRIORITY_MARKS } from '../task.messages';
import { DueLine } from './DueLine.component';
import { PriorityMark } from './PriorityMark.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

const rowBorderWidth = 1;
const overdueEdgeWidth = 4;

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem">
          <Link href={{ pathname: '/tasks/[id]', params: { id: task.id } }} asChild>
            <Pressable
              aria-label={toRowLabel(task.title, task.priority)}
              style={StyleSheet.flatten([
                styles.row,
                task.dueStatus === 'overdue' && styles.overdueRow,
              ])}
            >
              <View role="img" aria-label={taskStatusLabels[task.status]}>
                <TaskStatusIcon status={task.status} />
              </View>
              <View style={styles.details}>
                <ThemedText style={styles.title}>{task.title}</ThemedText>
                {(task.dueText !== null || task.priority !== 'none') && (
                  <View style={styles.secondLine}>
                    {task.dueText !== null && (
                      <DueLine
                        dueText={task.dueText}
                        isOverdue={task.dueStatus === 'overdue'}
                        repeatText={task.repeatText}
                      />
                    )}
                    {task.priority !== 'none' && <PriorityMark priority={task.priority} />}
                  </View>
                )}
              </View>
              <View style={styles.summary}>
                <ThemedText variant="muted" style={styles.caption}>
                  {toStepCountText(task.steps)}
                </ThemedText>
                <ThemedText variant="muted" style={styles.caption}>
                  {toTaskEstimateText(task.steps)}
                </ThemedText>
              </View>
            </Pressable>
          </Link>
        </View>
      ))}
    </View>
  );
}

function toRowLabel(title: string, priority: TaskPriority): string {
  return priority === 'none' ? title : `${title}, ${PRIORITY_MARKS[priority].spoken}`;
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.lg,
    minHeight: rowMinHeight,
    borderWidth: rowBorderWidth,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  overdueRow: {
    paddingLeft: spacing.lg - overdueEdgeWidth + rowBorderWidth,
    borderLeftWidth: overdueEdgeWidth,
    borderLeftColor: colors.destructive,
  },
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
  summary: { alignItems: 'flex-end', flexShrink: 0 },
  caption: { fontSize: fontSize.caption },
}));
