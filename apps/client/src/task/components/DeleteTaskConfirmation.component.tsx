import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import type { DeleteTaskConfirmationProps } from '../task.domain';

export function DeleteTaskConfirmation({
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteTaskConfirmationProps) {
  return (
    <View style={styles.confirmation}>
      <Text aria-live="polite">Delete this task?</Text>
      <SubmitButton title="Delete" busyTitle="Deleting…" isBusy={isDeleting} onPress={onConfirm} />
      <Button title="Cancel" disabled={isDeleting} onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  confirmation: { gap: 12 },
});
