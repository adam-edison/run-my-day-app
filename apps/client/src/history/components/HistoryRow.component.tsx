import { historyKindLabels } from '@run-my-day/core/history-screen';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { HistoryRowProps } from '../history.domain';

export function HistoryRow({ entry, isStriped, onOpen }: HistoryRowProps) {
  const styles = useStyles();
  const { id, time, title, change, kind } = entry;

  return (
    <View role="listitem">
      <Pressable
        role="button"
        aria-label={`${time}, ${title}, ${change}, ${historyKindLabels[kind]}`}
        style={[styles.row, isStriped && styles.stripedRow]}
        onPress={() => onOpen(id)}
      >
        <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
          {time}
        </ThemedText>
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.change}>
          {change}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: rowMinHeight,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  time: { width: 36, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
  change: { flexShrink: 0, paddingLeft: 10, fontSize: 13.5, lineHeight: 18 },
}));
