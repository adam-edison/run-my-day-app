import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { SaveViewDialogProps } from '../task-view.domain';

export function SaveViewDialog({ save }: SaveViewDialogProps) {
  return (
    <Dialog
      title="Save view"
      isOpen={save.isOpen}
      isDismissible={!save.isSaving}
      footer={
        <SubmitButton
          title="Save"
          busyTitle="Saving…"
          isBusy={save.isSaving}
          onPress={save.onSave}
        />
      }
      onClose={save.onClose}
    >
      <FormField
        label="Name"
        autoFocus
        value={save.name}
        errorMessage={save.nameProblem}
        onChangeText={save.onNameChange}
        onSubmitEditing={save.onSave}
      />
      <FormErrorMessage message={save.problem} nativeID="save-view-problem" />
    </Dialog>
  );
}
