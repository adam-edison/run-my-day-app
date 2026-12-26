import { StyleSheet } from 'react-native';

import { SwitchField } from '../../form/components/SwitchField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { DueOptionalSwitchProps } from '../due.domain';

export function DueOptionalSwitch({
  isOptional,
  canEdit,
  onChangeOptional,
}: DueOptionalSwitchProps) {
  return (
    <SwitchField
      label="Optional"
      isOn={isOptional}
      isDisabled={!canEdit}
      onChange={onChangeOptional}
    >
      <ThemedText numberOfLines={1} style={styles.text}>
        <ThemedText style={styles.label}>Optional</ThemedText>
        <ThemedText variant="muted"> · never overdue</ThemedText>
      </ThemedText>
    </SwitchField>
  );
}

const styles = StyleSheet.create({
  text: { flex: 1, minWidth: 0 },
  label: { fontFamily: fontFamily.medium },
});
