import { StyleSheet } from 'react-native';

import { SwitchField } from '../../form/components/SwitchField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { StepSettingsDialogProps } from '../step-dialog.domain';

const WAIT_FOR_DONE = 'Wait for done';

export function StepSettingsDialog({
  name,
  waitForDone,
  onChangeWaitForDone,
  onClose,
}: StepSettingsDialogProps) {
  return (
    <Dialog title={name} isOpen onClose={onClose}>
      <SwitchField label={WAIT_FOR_DONE} isOn={waitForDone} onChange={onChangeWaitForDone}>
        <ThemedText style={styles.label}>{WAIT_FOR_DONE}</ThemedText>
      </SwitchField>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  label: { flex: 1 },
});
