import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { spacing } from '../../theme/theme.domain';
import type { DigitDialogButtonsProps } from '../step-dialog.domain';

export function DigitDialogButtons({
  okTitle,
  inputRef,
  onChoose,
  onClose,
}: DigitDialogButtonsProps) {
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <Button title="Cancel" onPress={onClose} />
      </View>
      <View style={styles.cell}>
        <Button
          title={okTitle}
          variant="primary"
          onPress={() => {
            inputRef.current?.focus();
            onChoose();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1 },
});
