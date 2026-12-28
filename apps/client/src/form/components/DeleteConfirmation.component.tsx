import { Button } from './Button.component';
import { FormErrorMessage } from './FormErrorMessage.component';
import { SubmitButton } from './SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { DeleteConfirmationProps } from '../editor.domain';

export function DeleteConfirmation({
  title,
  actionTitle = 'Delete',
  busyTitle = 'Deleting…',
  isOpen,
  isDeleting,
  detail = '',
  problem = null,
  onConfirm,
  onCancel,
  onDismiss,
}: DeleteConfirmationProps) {
  return (
    <Dialog
      title={title}
      isOpen={isOpen}
      isDismissible={!isDeleting}
      onDismiss={onDismiss}
      onClose={onCancel}
    >
      {detail !== '' && <ThemedText variant="muted">{detail}</ThemedText>}
      <FormErrorMessage message={problem} />
      <SubmitButton
        title={actionTitle}
        variant="destructive"
        busyTitle={busyTitle}
        isBusy={isDeleting}
        onPress={onConfirm}
      />
      <Button title="Cancel" disabled={isDeleting} onPress={onCancel} />
    </Dialog>
  );
}
