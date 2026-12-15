import { taskStatusLabels, toTaskEstimateText } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { DueLabel } from './DueLabel.component';
import { RepeatLabel } from './RepeatLabel.component';
import { TaskStatusIcon } from './TaskStatusIcon.component';

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem">
          <Link href={{ pathname: '/tasks/[id]', params: { id: task.id } }} asChild>
            <Pressable aria-label={task.title} style={styles.row}>
              <View role="img" aria-label={taskStatusLabels[task.status]}>
                <TaskStatusIcon status={task.status} />
              </View>
              <View style={styles.details}>
                <ThemedText style={styles.title}>{task.title}</ThemedText>
                {task.dueText !== null && (
                  <View style={styles.due}>
                    {task.repeatText !== null && <RepeatLabel repeatText={task.repeatText} />}
                    <DueLabel task={task} />
                  </View>
                )}
              </View>
              <ThemedText variant="muted" style={styles.caption}>
                {toTaskEstimateText(task.steps)}
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      ))}
    </View>
  );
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
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  details: { flex: 1 },
  due: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: spacing.xs,
    columnGap: spacing.sm,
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
