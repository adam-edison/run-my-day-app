import { repeatEndsChoiceSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormField } from '../../form/components/FormField.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatEndsFieldsProps } from '../repeat.domain';
import { REPEAT_ENDS_CHOICES } from '../task.messages';

export function RepeatEndsFields({ repeat, canEdit, onChangeRepeat }: RepeatEndsFieldsProps) {
  return (
    <View style={styles.section}>
      <ChoiceField
        label="Repeat ends"
        choices={REPEAT_ENDS_CHOICES}
        selectedValue={repeat.ends}
        emptyLabel="Endless"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, ends: repeatEndsChoiceSchema.parse(value) })}
      />
      {repeat.ends === 'onDate' && (
        <FormField
          label="End date"
          placeholder="YYYY-MM-DD"
          value={repeat.endDate}
          editable={canEdit}
          onChangeText={endDate => onChangeRepeat({ ...repeat, endDate })}
        />
      )}
      {repeat.ends === 'afterCount' && (
        <FormField
          label="Repeat count"
          value={repeat.endCount}
          keyboardType="number-pad"
          editable={canEdit}
          onChangeText={endCount => onChangeRepeat({ ...repeat, endCount })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
