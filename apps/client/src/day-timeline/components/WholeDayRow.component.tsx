import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { WholeDayRowProps } from '../day-timeline.domain';

export function WholeDayRow({ row, index }: WholeDayRowProps) {
  const styles = useStyles();
  const { time, title, detail, isNow } = row;

  return (
    <RowListItem index={index} isCurrent={isNow} style={[styles.row, isNow && styles.nowRow]}>
      <ThemedText variant={isNow ? 'body' : 'muted'} style={styles.time}>
        {time}
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" style={styles.detail}>
        {detail}
      </ThemedText>
    </RowListItem>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: rowMinHeight },
  nowRow: { backgroundColor: colors.now },
  time: { width: 42, fontSize: 13, fontVariant: ['tabular-nums'] },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, lineHeight: 20 },
  detail: { fontSize: 13 },
}));
