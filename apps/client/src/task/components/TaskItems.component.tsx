import { toTaskEstimateText } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import Repeat from 'lucide-react-native/icons/repeat';
import { Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  radius,
  rowMinHeight,
  spacing,
} from '../../theme/theme.domain';
import type { TaskItemsProps } from '../task.domain';
import { DueLabel } from './DueLabel.component';
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from '../task.messages';

export function TaskItems({ tasks }: TaskItemsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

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
                {task.repeatText !== null && (
                  <View role="img" aria-label={`Repeats ${task.repeatText}`}>
                    <Repeat
                      size={14}
                      color={colors.mutedForeground}
                      strokeWidth={iconStrokeWidth}
                      aria-hidden
                    />
                  </View>
                )}
                <DueLabel task={task} />
              </View>
            )}
          </View>
          <ThemedText variant="muted" style={styles.caption}>
            {TASK_STATUS_LABELS[task.status]}
          </ThemedText>
          {task.priority !== 'none' && (
            <Text style={styles.priority}>{TASK_PRIORITY_LABELS[task.priority]}</Text>
          )}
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
  due: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: 6,
  },
  title: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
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
