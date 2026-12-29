import { toBackgroundTimeLeft, toMinutesLeftText } from '@run-my-day/core/routine-run';
import { Pressable } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { AlsoTodayRowProps } from '../day-timeline.domain';

export function AlsoTodayRow({ step, now, index, onPress }: AlsoTodayRowProps) {
  const styles = useStyles();
  const leftMilliseconds = toBackgroundTimeLeft(step, now);
  const timeText = toMinutesLeftText(leftMilliseconds);

  return (
    <RowListItem index={index} isCurrent={false}>
      <Pressable
        role="button"
        aria-label={`${step.stepTitle}, ${timeText}`}
        aria-haspopup="dialog"
        style={styles.row}
        onPress={onPress}
      >
        <ThemedText numberOfLines={1} style={styles.title}>
          {step.stepTitle}
        </ThemedText>
        <ThemedText variant="muted" style={styles.time}>
          {timeText}
        </ThemedText>
      </Pressable>
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: rowMinHeight },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, lineHeight: 20 },
  time: { fontSize: 13, fontVariant: ['tabular-nums'] },
}));
