import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ChoicePill } from '../../form/components/ChoicePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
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
        <View style={styles.skipRow}>
          <ChoicePill
            label="Skip weekends"
            text="Skip weekends"
            isChosen={draft.skipWeekends}
            isDisabled={!canEdit}
            onPress={props.onToggleSkipWeekends}
          />
          <ThemedText variant="muted" style={styles.hint}>
            {skipWeekendsHint}
          </ThemedText>
        </View>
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
  skipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  hint: { flexGrow: 1, flexBasis: 120 },
});
