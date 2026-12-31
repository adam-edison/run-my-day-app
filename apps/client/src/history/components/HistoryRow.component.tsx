import { historyKindLabels } from '@run-my-day/core/history-screen';
import { StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { HistoryRowProps } from '../history.domain';
import { HistoryRowFrame } from './HistoryRowFrame.component';
import { HistoryRowName } from './HistoryRowName.component';

export function HistoryRow({ row, isOpen, isStriped, onPress }: HistoryRowProps) {
  const { id, time, title, change, kind } = row;

  return (
    <HistoryRowFrame
      label={`${time}, ${title}, ${change}, ${historyKindLabels[kind]}`}
      change={change}
      isOpen={isOpen}
      isStriped={isStriped}
      style={styles.row}
      onPress={() => onPress(id)}
    >
      <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
        {time}
      </ThemedText>
      <HistoryRowName name={title} isStrong isOpen={isOpen} />
    </HistoryRowFrame>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10, height: rowMinHeight, paddingLeft: 15 },
  time: { width: 36, fontSize: 13.5, fontVariant: ['tabular-nums'] },
});
