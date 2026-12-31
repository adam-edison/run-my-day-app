import { StyleSheet, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { OverduePill } from '../../task/components/OverduePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { WholeDayRowProps } from '../day-timeline.domain';

export function WholeDayRow({ row, index }: WholeDayRowProps) {
  const styles = useStyles();
  const { time, title, detail, isNow, isOver, blockId } = row;
  const contents = (
    <>
      <ThemedText variant={isNow ? 'body' : 'muted'} style={styles.time}>
        {time}
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {isOver ? (
        <OverduePill text={detail} />
      ) : (
        <ThemedText variant="muted" style={styles.detail}>
          {detail}
        </ThemedText>
      )}
    </>
  );

  return (
    <RowListItem index={index} isCurrent={isNow} style={[styles.row, isNow && styles.nowRow]}>
      {blockId === null ? (
        <View style={styles.contents}>{contents}</View>
      ) : (
        <RowLink
          pathname="/blocks/[id]"
          id={blockId}
          label={`${time}, ${title}, ${detail}`}
          isDisabled={false}
          style={StyleSheet.flatten(styles.contents)}
        >
          {contents}
        </RowLink>
      )}
    </RowListItem>
  );
}

const useStyles = themedStyles(colors => ({
  row: { height: rowMinHeight, paddingHorizontal: 0 },
  nowRow: { backgroundColor: colors.now },
  contents: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: cardPadding,
  },
  time: { width: 42, fontSize: 13, fontVariant: ['tabular-nums'] },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, lineHeight: 20 },
  detail: { fontSize: 13 },
}));
