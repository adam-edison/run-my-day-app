import { daysOfTheWeek } from '@run-my-day/core/day-and-time';
import {
  completionUnitSchema,
  monthlyOnChoiceSchema,
  toMonthlyOnChoices,
  toMonthlyOnLabel,
} from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ChoicePill } from '../../form/components/ChoicePill.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { MONTH_DAY_HINT, REPEAT_UNIT_CHOICES, SKIP_WEEKENDS_HINT } from '../task.messages';
import { RepeatDays } from './RepeatDays.component';

const daysPerWeek = 7;

export function RepeatIntervalFields({
  repeat,
  dueDate,
  canEdit,
  onChangeRepeat,
}: RepeatCustomFieldsProps) {
  const isDueValid = toMonthlyOnLabel('day', dueDate) !== '';
  const isDueDates = repeat.type === 'dueDates';

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <View style={styles.every}>
          <FormField
            label="Every"
            value={repeat.interval}
            keyboardType="number-pad"
            editable={canEdit}
            onChangeText={interval => onChangeRepeat({ ...repeat, interval })}
          />
        </View>
        <ChoiceField
          label="Unit"
          choices={REPEAT_UNIT_CHOICES}
          selectedValue={repeat.unit}
          emptyLabel="Day"
          disabled={!canEdit}
          onChoose={value => {
            const unit = completionUnitSchema.parse(value);
            const days = repeat.days.length > 0 ? repeat.days : [toDueDay(dueDate)];
            onChangeRepeat({ ...repeat, unit, days });
          }}
        />
      </View>
      {isDueDates && repeat.unit === 'weeks' && (
        <RepeatDays
          days={repeat.days}
          canEdit={canEdit}
          onChangeDays={days => onChangeRepeat({ ...repeat, days })}
        />
      )}
      {isDueDates && repeat.unit === 'months' && isDueValid && (
        <ChoiceField
          label="On"
          description={MONTH_DAY_HINT}
          choices={toMonthlyOnChoices(dueDate).map(choice => ({
            value: choice,
            label: toMonthlyOnLabel(choice, dueDate),
          }))}
          selectedValue={repeat.monthlyOn}
          emptyLabel="Choose a day"
          disabled={!canEdit}
          onChoose={value =>
            onChangeRepeat({ ...repeat, monthlyOn: monthlyOnChoiceSchema.parse(value) })
          }
        />
      )}
      {isDueDates && repeat.unit === 'days' && (
        <View style={styles.row}>
          <ChoicePill
            role="checkbox"
            label="Skip weekends"
            text="Skip weekends"
            isChosen={repeat.skipWeekends}
            isDisabled={!canEdit}
            onPress={() => onChangeRepeat({ ...repeat, skipWeekends: !repeat.skipWeekends })}
          />
          <ThemedText variant="muted" style={styles.every}>
            {SKIP_WEEKENDS_HINT}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

function toDueDay(dueDate: string) {
  const weekday = new Date(`${dueDate}T00:00:00Z`).getUTCDay();
  return daysOfTheWeek[(weekday + daysPerWeek - 1) % daysPerWeek] ?? 'monday';
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  every: { flexGrow: 1, flexBasis: 120 },
});
