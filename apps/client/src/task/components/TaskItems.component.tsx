import { toTaskEstimateText } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { DueLabel } from './DueLabel.component';
import { TASK_STATUS_LABELS } from '../task.messages';

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <View key={task.id} role="listitem" style={styles.row}>
          <View style={styles.details}>
            <Link
              href={{ pathname: '/tasks/[id]', params: { id: task.id } }}
              role="link"
              style={styles.title}
            >
              {task.title}
            </Link>
            {task.dueText !== null && (
              <View style={styles.due}>
                <DueLabel task={task} />
              </View>
            )}
          </View>
          <ThemedText variant="muted" style={styles.caption}>
            {TASK_STATUS_LABELS[task.status]}
          </ThemedText>
          <ThemedText variant="muted" style={styles.caption}>
            {toTaskEstimateText(task.steps)}
          </ThemedText>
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
    paddingRight: spacing.lg,
    minHeight: rowMinHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  details: { flex: 1 },
  due: { alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingBottom: 6 },
  title: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  caption: { fontSize: fontSize.caption },
}));
