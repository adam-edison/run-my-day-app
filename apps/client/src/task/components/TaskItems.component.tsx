import { toTaskEstimateText } from '@run-my-day/core/task';
import { Text, View } from 'react-native';

import { LinkRow } from '../../layout/components/LinkRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from '../task.messages';

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label="Tasks" style={styles.list}>
      {tasks.map(task => (
        <LinkRow
          key={task.id}
          href={{ pathname: '/tasks/[id]', params: { id: task.id } }}
          title={task.title}
        >
          <ThemedText variant="muted" style={styles.caption}>
            {TASK_STATUS_LABELS[task.status]}
          </ThemedText>
          {task.priority !== 'none' && (
            <Text style={styles.priority}>{TASK_PRIORITY_LABELS[task.priority]}</Text>
          )}
          <ThemedText variant="muted" style={styles.caption}>
            {toTaskEstimateText(task.steps)}
          </ThemedText>
        </LinkRow>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  caption: { fontSize: fontSize.caption },
  priority: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    lineHeight: 26,
  },
}));
