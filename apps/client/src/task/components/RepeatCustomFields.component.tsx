import { repeatTypeSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { REPEAT_TYPE_CHOICES, REPEAT_TYPE_DESCRIPTION } from '../task.messages';
import { RepeatIntervalFields } from './RepeatIntervalFields.component';
import { RepeatSpecificDates } from './RepeatSpecificDates.component';

export function RepeatCustomFields(props: RepeatCustomFieldsProps) {
  const { repeat, repeatError, canEdit, onChangeRepeat } = props;

  return (
    <View style={styles.custom}>
      <ChoiceField
        label="Repeat by"
        description={REPEAT_TYPE_DESCRIPTION}
        choices={REPEAT_TYPE_CHOICES}
        selectedValue={repeat.type}
        emptyLabel="By due dates"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, type: repeatTypeSchema.parse(value) })}
      />
      {repeat.type === 'specificDates' ? (
        <RepeatSpecificDates {...props} />
      ) : (
        <RepeatIntervalFields {...props} />
      )}
      <FormErrorMessage message={repeatError} />
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { gap: spacing.sm },
});
