import { repeatPresetSchema, toPresetLabel } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatPresetFieldsProps } from '../repeat.domain';
import { REPEAT_PRESET_CHOICES } from '../task.messages';
import { RepeatEndsChoice } from './RepeatEndsChoice.component';
import { RepeatEndsInputs } from './RepeatEndsInputs.component';

export function RepeatFields({
  repeat,
  dueDate,
  repeatError,
  canEdit,
  onChangeRepeat,
  onEditCustom,
}: RepeatPresetFieldsProps) {
  const { preset } = repeat;
  const isRepeating = preset !== 'none';
  const isCustom = preset === 'custom';
  const hasEnds = isRepeating && !isCustom;
  const presetChoices = REPEAT_PRESET_CHOICES.map(choice => ({
    ...choice,
    label: toPresetLabel(choice.value, dueDate) || choice.label,
  }));

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <View style={styles.choice}>
          <ChoiceField
            label="Repeat"
            isLabelShown={false}
            choices={presetChoices}
            selectedValue={preset}
            emptyLabel="Does not repeat"
            disabled={!canEdit}
            clearLabel="Remove the repeat"
            onChoose={value => {
              const chosen = repeatPresetSchema.parse(value);
              onChangeRepeat({ ...repeat, preset: chosen });
              if (chosen === 'custom') {
                onEditCustom();
              }
            }}
            onClear={isRepeating ? () => onChangeRepeat({ ...repeat, preset: 'none' }) : undefined}
          />
        </View>
        {hasEnds && (
          <View style={styles.choice}>
            <RepeatEndsChoice
              repeat={repeat}
              isLabelShown={false}
              canEdit={canEdit}
              onChangeRepeat={onChangeRepeat}
            />
          </View>
        )}
      </View>
      {hasEnds && (
        <RepeatEndsInputs repeat={repeat} canEdit={canEdit} onChangeRepeat={onChangeRepeat} />
      )}
      <FormErrorMessage message={repeatError} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  choice: { flex: 1 },
});
