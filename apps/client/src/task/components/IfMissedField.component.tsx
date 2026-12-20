import { StyleSheet, View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, spacing } from '../../theme/theme.domain';
import { type IfMissedFieldProps, ifMissedChoices, ifMissedExplanations } from '../repeat.domain';

export function IfMissedField({ ifMissed, canEdit, onChooseIfMissed }: IfMissedFieldProps) {
  return (
    <View style={styles.field}>
      <ThemedText numberOfLines={1}>
        <ThemedText style={styles.label}>If missed</ThemedText>
        <ThemedText variant="muted"> · {ifMissedExplanations[ifMissed]}</ThemedText>
      </ThemedText>
      <ChoiceField
        label="If missed"
        isLabelShown={false}
        choices={ifMissedChoices}
        selectedValue={ifMissed}
        emptyLabel="Owe all"
        disabled={!canEdit}
        isStacked
        onChoose={onChooseIfMissed}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontFamily: fontFamily.medium },
});
