import { formatEstimate } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { TooLongRowProps } from '../task.domain';
import { toOtherTaskTitle, toTooLongRowLabel } from '../limit-parts.messages';
import { OverduePill } from './OverduePill.component';

export function TooLongRow({ step, isStriped }: TooLongRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { taskId, stepId, stepTitle, estimateSeconds } = step;
  const taskTitle = toOtherTaskTitle(step);
  const rowStyle = StyleSheet.flatten([styles.row, isStriped && styles.stripedRow]);

  return (
    <View role="listitem">
      <Link
        href={{ pathname: '/tasks/[id]/steps/[step]', params: { id: taskId, step: stepId } }}
        asChild
      >
        <Pressable aria-label={toTooLongRowLabel(step)} style={rowStyle}>
          <View style={styles.names}>
            <ThemedText numberOfLines={taskTitle === null ? 2 : 1} style={styles.title}>
              {stepTitle}
            </ThemedText>
            {taskTitle !== null && (
              <ThemedText variant="muted" numberOfLines={1} style={styles.task}>
                {taskTitle}
              </ThemedText>
            )}
          </View>
          <OverduePill text={formatEstimate(estimateSeconds)} />
          <ChevronRight
            size={18}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </Pressable>
      </Link>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: rowMinHeight,
    paddingLeft: cardPadding,
    paddingRight: 11,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  names: { flex: 1, minWidth: 0 },
  title: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  task: { fontSize: 13.5, lineHeight: 18 },
}));
