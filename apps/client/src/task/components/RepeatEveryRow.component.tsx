import { StyleSheet, View } from 'react-native';

import { ChoiceBox } from '../../form/components/ChoiceBox.component';
import { FormField } from '../../form/components/FormField.component';
import { OptionRow } from '../../layout/components/OptionRow.component';
import {
  type CustomRepeatPageProps,
  repeatUnitChoices,
  repeatUnitsChoices,
  toChoiceLabel,
} from '../repeat.domain';

export function RepeatEveryRow({
  draft,
  canEdit,
  onChangeInterval,
  onChooseUnit,
}: CustomRepeatPageProps) {
  const unitChoices = Number(draft.interval) > 1 ? repeatUnitsChoices : repeatUnitChoices;

  return (
    <OptionRow label="Every" isTall>
      <View style={styles.interval}>
        <FormField
          label="Every"
          isLabelShown={false}
          value={draft.interval}
          keyboardType="number-pad"
          isRequired={false}
          editable={canEdit}
          valueStyle={styles.number}
          onChangeText={onChangeInterval}
        />
      </View>
      <ChoiceBox
        label="Unit"
        valueText={toChoiceLabel(unitChoices, draft.unit)}
        choices={unitChoices}
        selectedValue={draft.unit}
        isDisabled={!canEdit}
        onChoose={onChooseUnit}
      />
    </OptionRow>
  );
}

const styles = StyleSheet.create({
  interval: { width: 58 },
  number: { textAlign: 'center' },
});
