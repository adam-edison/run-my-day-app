import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, spacing } from '../../theme/theme.domain';
import {
  type CustomRepeatPageProps,
  repeatUnitChoices,
  repeatUnitsChoices,
} from '../repeat.domain';

export function RepeatEveryRow({
  draft,
  canEdit,
  onChangeInterval,
  onChooseUnit,
}: CustomRepeatPageProps) {
  const isDueDates = draft.type === 'dueDates';
  const unitChoices = Number(draft.interval) > 1 ? repeatUnitsChoices : repeatUnitChoices;

  return (
    <View style={styles.row}>
      {isDueDates && <ThemedText style={styles.label}>Every</ThemedText>}
      <View style={styles.interval}>
        <FormField
          label="Every"
          isLabelShown={false}
          value={draft.interval}
          keyboardType="number-pad"
          isRequired={false}
          editable={canEdit}
          onChangeText={onChangeInterval}
        />
      </View>
      <View style={styles.unit}>
        <ChoiceField
          label="Unit"
          isLabelShown={false}
          choices={unitChoices}
          selectedValue={draft.unit}
          emptyLabel="Day"
          disabled={!canEdit}
          isStacked
          onChoose={onChooseUnit}
        />
      </View>
      {!isDueDates && <ThemedText style={styles.label}>after completion</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  label: { fontFamily: fontFamily.medium },
  interval: { width: 80 },
  unit: { flexGrow: 1, flexBasis: 140 },
});
