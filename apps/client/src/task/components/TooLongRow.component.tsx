import { formatEstimate } from '@run-my-day/core/task';
import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { TooLongRowProps } from '../task.domain';
import { toTooLongRowLabel } from '../limit-parts.messages';
import { OverduePill } from './OverduePill.component';

const stepIndent = 48;

export function TooLongRow({ step }: TooLongRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { taskId, stepId, stepTitle, estimateSeconds } = step;

  return (
    <View role="listitem">
      <Link
        href={{ pathname: '/tasks/[id]/steps/[step]', params: { id: taskId, step: stepId } }}
        asChild
      >
        <Pressable aria-label={toTooLongRowLabel(step)} style={styles.row}>
          <ThemedText numberOfLines={2} style={styles.title}>
            {stepTitle}
          </ThemedText>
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
    paddingLeft: stepIndent,
    paddingRight: 11,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  title: { flex: 1, minWidth: 0, lineHeight: 20 },
}));
