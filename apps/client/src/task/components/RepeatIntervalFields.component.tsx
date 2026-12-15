import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { CheckboxField } from '../../form/components/CheckboxField.component';
import { spacing } from '../../theme/theme.domain';
import { type CustomRepeatPageProps, monthDayHint, skipWeekendsHint } from '../repeat.domain';
import { RepeatDays } from './RepeatDays.component';
import { RepeatEveryRow } from './RepeatEveryRow.component';

export function RepeatIntervalFields(props: CustomRepeatPageProps) {
  const { draft, monthlyOnChoices, canEdit } = props;
  const isDueDates = draft.type === 'dueDates';

  return (
    <View style={styles.section}>
      <RepeatEveryRow {...props} />
      {isDueDates && draft.unit === 'days' && (
        <CheckboxField
          label="Skip weekends"
          hint={skipWeekendsHint}
          isChecked={draft.skipWeekends}
          isDisabled={!canEdit}
          onPress={props.onToggleSkipWeekends}
        />
      )}
      {isDueDates && draft.unit === 'weeks' && <RepeatDays {...props} />}
      {isDueDates && draft.unit === 'months' && (
        <ChoiceField
          label="On"
          description={draft.monthlyOn === 'day' ? monthDayHint : undefined}
          choices={monthlyOnChoices}
          selectedValue={draft.monthlyOn}
          emptyLabel="Choose a day"
          disabled={!canEdit}
          isStacked
          onChoose={props.onChooseMonthlyOn}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
});
