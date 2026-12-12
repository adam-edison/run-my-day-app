import {
  monthlyDaySchema,
  monthlyPositionSchema,
  repeatFrequencySchema,
} from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { spacing } from '../../theme/theme.domain';
import type { RepeatPartProps } from '../task.domain';
import {
  MONTHLY_DAY_CHOICES,
  MONTHLY_ON_CHOICES,
  MONTHLY_POSITION_CHOICES,
  REPEAT_FREQUENCY_CHOICES,
  WEEKDAY_HINT,
} from '../task.messages';
import { RepeatDays } from './RepeatDays.component';

export function CustomRepeat({
  repeat,
  repeatError,
  canEdit,
  onChangeRepeat,
  onSave,
}: RepeatPartProps) {
  const saveOnShortcut = useSaveShortcut(onSave);
  const isMonthlyPosition = repeat.frequency === 'monthly' && repeat.monthlyOn === 'position';

  return (
    <View style={styles.custom}>
      <FormField
        label="Every"
        value={repeat.interval}
        errorMessage={repeatError}
        keyboardType="number-pad"
        editable={canEdit}
        onChangeText={interval => onChangeRepeat({ ...repeat, interval })}
        onKeyPress={saveOnShortcut}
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
  );
}

const styles = StyleSheet.create({
  custom: { gap: spacing.sm },
});
