import { taskStatusSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoicePill } from '../../form/components/ChoicePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StatusChoiceProps } from '../task.domain';
import { TASK_STATUS_LABELS } from '../task.messages';

export function StatusChoice({ status, canEdit, onChangeStatus }: StatusChoiceProps) {
  return (
    <View style={styles.section}>
      <ThemedText variant="label">Status</ThemedText>
      <View role="radiogroup" aria-label="Status" style={styles.options}>
        {taskStatusSchema.options.map(option => (
          <ChoicePill
            key={option}
            role="radio"
            label={TASK_STATUS_LABELS[option]}
            text={TASK_STATUS_LABELS[option]}
            isChosen={option === status}
            isDisabled={!canEdit || option === 'done'}
            onPress={() => {
              if (option !== 'done') {
                onChangeStatus(option);
              }
            }}
          />
        ))}
      </View>
      {status !== 'done' && (
        <ThemedText variant="muted">A task becomes Done when all its steps are done.</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
