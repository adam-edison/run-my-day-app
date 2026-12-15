import { useState } from 'react';

import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { SaveViewDialogProps } from '../task-view.domain';

export function SaveViewDialog({ save }: SaveViewDialogProps) {
  const [name, setName] = useState(save.initialName);
  const [problem] = save.problems;

  return (
    <Dialog
      title="Save view"
      isOpen={save.isOpen}
      isDismissible
      footer={
        <SubmitButton
          title="Save"
          busyTitle="Saving…"
          isBusy={save.isSaving}
          onPress={() => save.onSave(name)}
        />
      }
      onClose={save.onClose}
    >
      <FormField
        label="Name"
        value={name}
        errorMessage={problem ?? null}
        onChangeText={setName}
        onSubmitEditing={() => save.onSave(name)}
      />
    </Dialog>
  );
}
