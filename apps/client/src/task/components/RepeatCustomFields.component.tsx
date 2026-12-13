import { customUnitSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { REPEAT_UNIT_CHOICES, REPEAT_UNIT_DESCRIPTION } from '../task.messages';
import { RepeatDateFields } from './RepeatDateFields.component';
import { RepeatDays } from './RepeatDays.component';

export function RepeatCustomFields({
  repeat,
  repeatError,
  canEdit,
  onChangeRepeat,
}: RepeatCustomFieldsProps) {
  const isAfterCompletion = repeat.unit.endsWith('AfterCompletion');

  return (
    <View style={styles.custom}>
      <FormField
        label={isAfterCompletion ? 'How many' : 'Every'}
        value={repeat.interval}
        keyboardType="number-pad"
        editable={canEdit}
        onChangeText={interval => onChangeRepeat({ ...repeat, interval })}
      />
      <ChoiceField
        label="Unit"
        description={REPEAT_UNIT_DESCRIPTION}
        choices={REPEAT_UNIT_CHOICES}
        selectedValue={repeat.unit}
        emptyLabel="Choose a unit"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, unit: customUnitSchema.parse(value) })}
      />
      {repeat.unit === 'weeks' && (
        <RepeatDays
          days={repeat.days}
          canEdit={canEdit}
          onChangeDays={days => onChangeRepeat({ ...repeat, days })}
        />
      )}
      <RepeatDateFields repeat={repeat} canEdit={canEdit} onChangeRepeat={onChangeRepeat} />
      <FormErrorMessage message={repeatError} />
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: spacing.sm },
});
