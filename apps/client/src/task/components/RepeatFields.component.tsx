import { repeatPresetSchema, toPresetLabel } from '@run-my-day/core/task';
import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { IconButton } from '../../form/components/IconButton.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { REPEAT_PRESET_CHOICES } from '../task.messages';
import { RepeatCustomFields } from './RepeatCustomFields.component';
import { RepeatEndsFields } from './RepeatEndsFields.component';

export function RepeatFields(props: RepeatCustomFieldsProps) {
  const { repeat, dueDate, repeatError, canEdit, onChangeRepeat } = props;
  const { preset } = repeat;
  const isRepeating = preset !== 'none';
  const isCustom = preset === 'custom';
  const hasEnds = isRepeating && !(isCustom && repeat.type === 'specificDates');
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
            choices={presetChoices}
            selectedValue={preset}
            emptyLabel="Does not repeat"
            disabled={!canEdit}
            onChoose={value =>
              onChangeRepeat({ ...repeat, preset: repeatPresetSchema.parse(value) })
            }
          />
        </View>
        {isRepeating && (
          <IconButton
            label="Remove the repeat"
            icon={X}
            disabled={!canEdit}
            onPress={() => onChangeRepeat({ ...repeat, preset: 'none' })}
          />
        )}
      </View>
      {isCustom && <RepeatCustomFields {...props} />}
      {hasEnds && (
        <RepeatEndsFields repeat={repeat} canEdit={canEdit} onChangeRepeat={onChangeRepeat} />
      )}
      {!isCustom && <FormErrorMessage message={repeatError} />}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  choice: { flex: 1 },
});
