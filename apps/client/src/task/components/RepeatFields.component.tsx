import { repeatPresetSchema, toPresetLabel } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatFieldsProps } from '../repeat.domain';
import { REPEAT_PRESET_CHOICES } from '../task.messages';
import { RepeatCustomFields } from './RepeatCustomFields.component';

export function RepeatFields({
  repeat,
  dueDate,
  repeatError,
  canEdit,
  onChangeRepeat,
}: RepeatFieldsProps) {
  const isCustom = repeat.preset === 'custom';
  const presetChoices = REPEAT_PRESET_CHOICES.map(choice => ({
    ...choice,
    label: toPresetLabel(choice.value, repeat, dueDate) || choice.label,
  }));

  return (
    <View style={styles.section}>
      <ChoiceField
        label="Repeats"
        description="Each time you complete the task, its due date moves forward."
        choices={presetChoices}
        selectedValue={repeat.preset}
        emptyLabel="Choose a repeat"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, preset: repeatPresetSchema.parse(value) })}
      />
      {isCustom && (
        <RepeatCustomFields
          repeat={repeat}
          repeatError={repeatError}
          canEdit={canEdit}
          onChangeRepeat={onChangeRepeat}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
