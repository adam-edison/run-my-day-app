import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ChoicePill } from '../../form/components/ChoicePill.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, spacing } from '../../theme/theme.domain';
import {
  type CustomRepeatPageProps,
  monthDayHint,
  repeatUnitChoices,
  skipWeekendsHint,
} from '../repeat.domain';
import { RepeatDays } from './RepeatDays.component';

export function RepeatIntervalFields(props: CustomRepeatPageProps) {
  const { draft, monthlyOnChoices, canEdit } = props;
  const isDueDates = draft.type === 'dueDates';

  return (
    <View style={styles.section}>
      <View style={styles.everyRow}>
        <ThemedText style={styles.label}>Every</ThemedText>
        <View style={styles.interval}>
          <FormField
            label="Every"
            isLabelShown={false}
            value={draft.interval}
            keyboardType="number-pad"
            isRequired={false}
            editable={canEdit}
            onChangeText={props.onChangeInterval}
          />
        </View>
        <View style={styles.unit}>
          <ChoiceField
            label="Unit"
            isLabelShown={false}
            choices={repeatUnitChoices}
            selectedValue={draft.unit}
            emptyLabel="Day"
            disabled={!canEdit}
            isStacked
            onChoose={props.onChooseUnit}
          />
        </View>
      </View>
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
  everyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontFamily: fontFamily.medium },
  interval: { width: 80 },
  unit: { flex: 1 },
  skipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  hint: { flexGrow: 1, flexBasis: 120 },
});
