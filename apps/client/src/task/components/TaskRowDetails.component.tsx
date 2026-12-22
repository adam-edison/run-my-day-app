import { toTaskSummaryText } from '@run-my-day/core/task';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import {
  taskRowDetailHeight,
  type TaskRowDetailsProps,
  taskRowDetailText,
  taskRowLineGap,
  taskRowTitleHeight,
} from '../task-row.domain';
import { PriorityMark } from './PriorityMark.component';
import { RepeatLabel } from './RepeatLabel.component';
import { TaskRowDue } from './TaskRowDue.component';

export function TaskRowDetails({ task }: TaskRowDetailsProps) {
  const styles = useStyles();

  return (
    <View style={styles.lines}>
      <View style={styles.titleLine}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {task.title}
        </ThemedText>
        {task.priority !== 'none' && <PriorityMark priority={task.priority} />}
      </View>
      <View style={styles.line}>
        <TaskRowDue dueText={task.dueText} dueStatus={task.dueStatus} />
        <ThemedText variant="muted" numberOfLines={1} style={styles.rightText}>
          {toTaskSummaryText(task.steps, task.groups)}
        </ThemedText>
      </View>
      <View style={styles.line}>
        <RepeatLabel repeatText={task.repeatText} />
        {task.repeatEndText !== '' && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.rightText}>
            {task.repeatEndText}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  lines: { flex: 1, minWidth: 0, gap: taskRowLineGap },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: taskRowTitleHeight,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    height: taskRowDetailHeight,
  },
  title: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: taskRowTitleHeight,
  },
  rightText: { ...taskRowDetailText, flexShrink: 0 },
}));
