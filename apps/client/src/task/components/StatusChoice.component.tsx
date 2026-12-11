import { type TaskStatus, taskStatusSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceGroup } from '../../form/components/ChoiceGroup.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StatusChoiceProps } from '../task.domain';
import { TASK_STATUS_LABELS } from '../task.messages';

const statusOptions = taskStatusSchema.options.map(value => ({
  value,
  label: TASK_STATUS_LABELS[value],
  isDisabled: value === 'done',
}));

export function StatusChoice({ status, canEdit, onChangeStatus }: StatusChoiceProps) {
  return (
    <View style={styles.section}>
      <ChoiceGroup
        label="Status"
        options={statusOptions}
        chosen={status}
        canEdit={canEdit}
        onChoose={option => chooseStatus(option, onChangeStatus)}
      />
      {status !== 'done' && (
        <ThemedText variant="muted">A task becomes Done when all its steps are done.</ThemedText>
      )}
    </View>
  );
}

function chooseStatus(option: TaskStatus, onChangeStatus: StatusChoiceProps['onChangeStatus']) {
  if (option !== 'done') {
    onChangeStatus(option);
  }
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
