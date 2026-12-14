import {
  completionUnitSchema,
  isCalendarDate,
  monthlyOnChoiceSchema,
  toDueWeekday,
  toMonthlyOnChoices,
  toMonthlyOnLabel,
} from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ChoicePill } from '../../form/components/ChoicePill.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { MONTH_DAY_HINT, REPEAT_UNIT_CHOICES, SKIP_WEEKENDS_HINT } from '../task.messages';
import { RepeatDays } from './RepeatDays.component';

export function RepeatIntervalFields({
  repeat,
  dueDate,
  canEdit,
  onChangeRepeat,
}: RepeatCustomFieldsProps) {
  const isDueValid = isCalendarDate(dueDate);
  const isDueDates = repeat.type === 'dueDates';

  return (
    <View style={styles.section}>
      <View style={styles.intervalRow}>
        <ThemedText style={styles.label}>Every</ThemedText>
        <View style={styles.interval}>
          <FormField
            label="Every"
            isLabelShown={false}
            value={repeat.interval}
            keyboardType="number-pad"
            editable={canEdit}
            onChangeText={interval => onChangeRepeat({ ...repeat, interval })}
          />
        </View>
        <View style={styles.unit}>
          <ChoiceField
            label="Unit"
            isLabelShown={false}
            choices={REPEAT_UNIT_CHOICES}
            selectedValue={repeat.unit}
            emptyLabel="Day"
            disabled={!canEdit}
            onChoose={value => {
              const unit = completionUnitSchema.parse(value);
              const hasDays = repeat.days.length > 0 || !isDueValid;
              const days = hasDays ? repeat.days : [toDueWeekday(dueDate)];
              onChangeRepeat({ ...repeat, unit, days });
            }}
          />
        </View>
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
          description={repeat.monthlyOn === 'day' ? MONTH_DAY_HINT : undefined}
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

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  intervalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontFamily: fontFamily.medium },
  interval: { width: 80 },
  unit: { flex: 1 },
  every: { flexGrow: 1, flexBasis: 120 },
});
