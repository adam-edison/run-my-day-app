import {
  monthlyDaySchema,
  monthlyPositionSchema,
  repeatBasisSchema,
  repeatFrequencySchema,
  repeatPresetSchema,
  toPresetAnchorText,
} from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatFieldsProps } from '../repeat.domain';
import {
  MONTHLY_DAY_CHOICES,
  WEEKDAY_HINT,
  MONTHLY_ON_CHOICES,
  MONTHLY_POSITION_CHOICES,
  REPEAT_BASIS_CHOICES,
  REPEAT_BASIS_DESCRIPTION,
  REPEAT_FREQUENCY_CHOICES,
  REPEAT_PRESET_CHOICES,
} from '../task.messages';
import { RepeatDays } from './RepeatDays.component';

export function RepeatFields({
  repeat,
  dueDate,
  repeatError,
  canEdit,
  onChangeRepeat,
}: RepeatFieldsProps) {
  const presetChoices = REPEAT_PRESET_CHOICES.map(choice => ({
    ...choice,
    label: `${choice.label}${toPresetAnchorText(choice.value, repeat, dueDate)}`,
  }));
  const isCustom = repeat.preset === 'custom';
  const isMonthlyPosition = repeat.frequency === 'monthly' && repeat.monthlyOn === 'position';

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
        <View style={styles.custom}>
          <FormField
            label="Every"
            value={repeat.interval}
            errorMessage={repeatError}
            keyboardType="number-pad"
            editable={canEdit}
            onChangeText={interval => onChangeRepeat({ ...repeat, interval })}
          />
          <ChoiceField
            label="Unit"
            choices={REPEAT_FREQUENCY_CHOICES}
            selectedValue={repeat.frequency}
            emptyLabel="Choose a unit"
            disabled={!canEdit}
            onChoose={value =>
              onChangeRepeat({ ...repeat, frequency: repeatFrequencySchema.parse(value) })
            }
          />
          {repeat.frequency === 'weekly' && (
            <RepeatDays
              days={repeat.days}
              canEdit={canEdit}
              onChangeDays={days => onChangeRepeat({ ...repeat, days })}
            />
          )}
          {repeat.frequency === 'monthly' && (
            <ChoiceField
              label="On"
              choices={MONTHLY_ON_CHOICES}
              selectedValue={repeat.monthlyOn}
              emptyLabel="Choose a day"
              disabled={!canEdit}
              onChoose={value =>
                onChangeRepeat({
                  ...repeat,
                  monthlyOn: value === 'position' ? 'position' : 'dueDay',
                })
              }
            />
          )}
          {isMonthlyPosition && (
            <ChoiceField
              label="Which one"
              choices={MONTHLY_POSITION_CHOICES}
              selectedValue={String(repeat.position)}
              emptyLabel="Choose one"
              disabled={!canEdit}
              onChoose={value => {
                const position = Number(value);
                onChangeRepeat({ ...repeat, position: monthlyPositionSchema.parse(position) });
              }}
            />
          )}
          {isMonthlyPosition && (
            <ChoiceField
              label="Day"
              description={WEEKDAY_HINT}
              choices={MONTHLY_DAY_CHOICES}
              selectedValue={repeat.positionDay}
              emptyLabel="Choose a day"
              disabled={!canEdit}
              onChoose={value =>
                onChangeRepeat({ ...repeat, positionDay: monthlyDaySchema.parse(value) })
              }
            />
          )}
        </View>
      )}
      {!isCustom && <FormErrorMessage message={repeatError} />}
      {repeat.preset !== 'none' && (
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
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  custom: { gap: spacing.sm },
});
