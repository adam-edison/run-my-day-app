import { StyleSheet, View } from 'react-native';

import { SegmentedChoice } from '../../form/components/SegmentedChoice.component';
import { Sheet } from '../../layout/components/Sheet.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { ViewLimitProps } from '../task-view.domain';
import { LIMIT_UNIT_CHOICES } from '../task-view.messages';
import { TaskViewLimitField } from './TaskViewLimitField.component';

export function TaskViewLimitSheet({ limit, isOpen, onClose, onChange }: ViewLimitProps) {
  return (
    <Sheet title="Limit" isOpen={isOpen} onClose={onClose}>
      <View style={styles.contents}>
        <ThemedText variant="muted" style={styles.explanation}>
          How much of this view shows here, and plays in a routine or a block.
        </ThemedText>
        <SegmentedChoice
          label="Limit by"
          choices={LIMIT_UNIT_CHOICES}
          chosenValue={limit?.unit ?? 'none'}
          onChoose={unit => onChange(unit === 'none' ? null : { unit, count: limit?.count ?? 1 })}
        />
        {limit !== null && <TaskViewLimitField limit={limit} onChange={onChange} />}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  contents: { paddingHorizontal: 15, paddingBottom: 16 },
  explanation: { paddingBottom: 10, fontSize: 13.5, lineHeight: 18 },
});
