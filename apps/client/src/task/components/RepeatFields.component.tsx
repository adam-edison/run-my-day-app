import {
  ifMissedSchema,
  repeatBasisSchema,
  type RepeatDraft,
  repeatPresetSchema,
} from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatFieldsProps } from '../task.domain';
import {
  IF_MISSED_CHOICES,
  IF_MISSED_DESCRIPTION,
  REPEAT_BASIS_CHOICES,
  REPEAT_BASIS_DESCRIPTION,
  REPEAT_PRESET_CHOICES,
} from '../task.messages';
import { CustomRepeat } from './CustomRepeat.component';
import { RepeatDatesField } from './RepeatDatesField.component';
import { RepeatEnds } from './RepeatEnds.component';

export function RepeatFields({
  repeat,
  repeatError,
  repeatEndsError,
  canEdit,
  onChangeRepeat,
  onSave,
}: RepeatFieldsProps) {
  const { isCustom, isDates, isRule, isByDueDate } = toRepeatSections(repeat);

  return (
    <View style={styles.section}>
      <ChoiceField
        label="Repeats"
        description="Each time you complete the task, its due date moves forward."
        choices={REPEAT_PRESET_CHOICES}
        selectedValue={repeat.preset}
        emptyLabel="Choose a repeat"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, preset: repeatPresetSchema.parse(value) })}
      />
      {isCustom && (
        <CustomRepeat
          repeat={repeat}
          repeatError={repeatError}
          canEdit={canEdit}
          onChangeRepeat={onChangeRepeat}
          onSave={onSave}
        />
      )}
      {isDates && (
        <RepeatDatesField
          repeat={repeat}
          repeatError={repeatError}
          canEdit={canEdit}
          onChangeRepeat={onChangeRepeat}
          onSave={onSave}
        />
      )}
      {isRule && !isCustom && <FormErrorMessage message={repeatError} />}
      {isRule && (
        <ChoiceField
          label="Repeat by"
          description={REPEAT_BASIS_DESCRIPTION}
          choices={REPEAT_BASIS_CHOICES}
          selectedValue={repeat.basis}
          emptyLabel="Choose a date"
          disabled={!canEdit}
          onChoose={value => onChangeRepeat({ ...repeat, basis: repeatBasisSchema.parse(value) })}
        />
      )}
      {isByDueDate && (
        <ChoiceField
          label="If missed"
          description={IF_MISSED_DESCRIPTION}
          choices={IF_MISSED_CHOICES}
          selectedValue={repeat.ifMissed}
          emptyLabel="Choose what happens"
          disabled={!canEdit}
          onChoose={value => onChangeRepeat({ ...repeat, ifMissed: ifMissedSchema.parse(value) })}
        />
      )}
      {isRule && (
        <RepeatEnds
          repeat={repeat}
          repeatEndsError={repeatEndsError}
          canEdit={canEdit}
          onChangeRepeat={onChangeRepeat}
          onSave={onSave}
        />
      )}
    </View>
  );
}

function toRepeatSections({ preset, basis }: RepeatDraft) {
  const isDates = preset === 'dates';
  const isRule = preset !== 'none' && !isDates;
  const isByDueDate = isDates || (isRule && basis === 'dueDate');
  return { isCustom: preset === 'custom', isDates, isRule, isByDueDate };
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
