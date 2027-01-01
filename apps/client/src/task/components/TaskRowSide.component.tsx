import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import type { TaskRowSideProps } from '../task-list.domain';
import { OverduePill } from './OverduePill.component';

export function TaskRowSide({ dueText, dueStatus, status, timeText }: TaskRowSideProps) {
  if (dueText === null && timeText === null) {
    return null;
  }

  return (
    <View style={styles.side}>
      {dueText !== null && dueStatus === 'overdue' && <OverduePill text={dueText} />}
      {dueText !== null && dueStatus !== 'overdue' && (
        <ThemedText
          variant="muted"
          numberOfLines={1}
          style={[styles.text, status === 'done' && styles.doneDueText]}
        >
          {dueText}
        </ThemedText>
      )}
      {timeText !== null && (
        <ThemedText variant="muted" numberOfLines={1} style={styles.text}>
          {timeText}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  side: { flexShrink: 0, alignItems: 'flex-end', gap: 2, paddingLeft: 10 },
  text: { fontSize: 13.5, lineHeight: 18 },
  doneDueText: { textDecorationLine: 'line-through' },
});
