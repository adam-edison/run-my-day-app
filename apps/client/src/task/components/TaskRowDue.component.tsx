import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { overduePillPadding } from '../due.domain';
import { taskRowDetailText, type TaskRowDueProps } from '../task-row.domain';
import { OverduePill } from './OverduePill.component';

export function TaskRowDue({ dueText, dueStatus }: TaskRowDueProps) {
  if (dueText === null) {
    return (
      <ThemedText variant="muted" style={taskRowDetailText}>
        No due date
      </ThemedText>
    );
  }

  if (dueStatus === 'overdue') {
    return (
      <View role="img" aria-label={`${dueText}, overdue`} style={[styles.due, styles.pill]}>
        <OverduePill text={dueText} />
      </View>
    );
  }

  return (
    <View role="img" aria-label={dueText} style={styles.due}>
      <ThemedText variant="muted" numberOfLines={1} style={taskRowDetailText}>
        {dueText}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  due: { flexShrink: 1, minWidth: 0 },
  pill: { marginLeft: -overduePillPadding },
});
