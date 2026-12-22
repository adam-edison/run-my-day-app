import { View } from 'react-native';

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
      <View
        role="img"
        aria-label={`${dueText}, overdue`}
        style={{ marginLeft: -overduePillPadding }}
      >
        <OverduePill text={dueText} />
      </View>
    );
  }

  return (
    <View role="img" aria-label={dueText}>
      <ThemedText variant="muted" style={taskRowDetailText}>
        {dueText}
      </ThemedText>
    </View>
  );
}
