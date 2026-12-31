import { formatEstimate } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import {
  fontFamily,
  fontSize,
  iconStrokeWidth,
  rowMinHeight,
  spacing,
} from '../../theme/theme.domain';
import type { StepLeftRowProps } from '../routine-run.domain';
import { toStepPath } from '../run-paths';

export function StepLeftRow({ step }: StepLeftRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { stepTitle, taskTitle, loopCount, neededSeconds } = step;
  const taskText = taskTitle === stepTitle ? [] : [taskTitle];
  const loopText = loopCount === 1 ? [] : [`${loopCount} loops`];
  const detail = [...taskText, ...loopText, formatEstimate(neededSeconds)].join(' · ');

  return (
    <View role="listitem" style={styles.item}>
      <Link href={toStepPath(step)} asChild>
        <Pressable style={StyleSheet.flatten(styles.row)}>
          <View style={styles.names}>
            <ThemedText numberOfLines={2} style={styles.name}>
              {stepTitle}
            </ThemedText>
            <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
              {detail}
            </ThemedText>
          </View>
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
  item: { borderBottomWidth: 1, borderColor: colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: rowMinHeight,
    paddingVertical: 6,
  },
  names: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.medium, overflowWrap: 'anywhere' },
  detail: { fontSize: fontSize.caption },
}));
