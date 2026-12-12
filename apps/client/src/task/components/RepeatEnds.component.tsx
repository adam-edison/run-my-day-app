import { repeatEndsTypeSchema } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { spacing } from '../../theme/theme.domain';
import type { RepeatEndsProps } from '../task.domain';
import { REPEAT_ENDS_CHOICES, REPEAT_ENDS_DESCRIPTION } from '../task.messages';

export function RepeatEnds({
  repeat,
  repeatEndsError,
  canEdit,
  onChangeRepeat,
  onSave,
}: RepeatEndsProps) {
  const saveOnShortcut = useSaveShortcut(onSave);

  return (
    <View style={styles.section}>
      <ChoiceField
        label="Ends"
        description={REPEAT_ENDS_DESCRIPTION}
        choices={REPEAT_ENDS_CHOICES}
        selectedValue={repeat.ends}
        emptyLabel="Choose an end"
        disabled={!canEdit}
        onChoose={value => onChangeRepeat({ ...repeat, ends: repeatEndsTypeSchema.parse(value) })}
      />
      {repeat.ends === 'onDate' && (
        <FormField
          label="End date"
          placeholder="YYYY-MM-DD"
          value={repeat.endDate}
          errorMessage={repeatEndsError}
          editable={canEdit}
          onChangeText={endDate => onChangeRepeat({ ...repeat, endDate })}
          onKeyPress={saveOnShortcut}
        />
      )}
      {repeat.ends === 'afterRepeats' && (
        <FormField
          label="Number of repeats"
          value={repeat.endRepeats}
          errorMessage={repeatEndsError}
          keyboardType="number-pad"
          editable={canEdit}
          onChangeText={endRepeats => onChangeRepeat({ ...repeat, endRepeats })}
          onKeyPress={saveOnShortcut}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
