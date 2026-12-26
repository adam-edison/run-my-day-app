import { type ComponentRef, useRef } from 'react';
import type { TextInput } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { RenameViewDialogProps } from '../task-view.domain';

export function RenameViewDialog({ rename }: RenameViewDialogProps) {
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <Dialog
      title="Rename view"
      isOpen={rename.isOpen}
      isDismissible={!rename.isSaving}
      footer={
        <SubmitButton
          title="Save"
          busyTitle="Saving…"
          isBusy={rename.isSaving}
          onPress={rename.onSave}
        />
      }
      onShow={() => nameRef.current?.focus()}
      onDismiss={rename.onDismiss}
      onClose={rename.onClose}
      onPressOutside={rename.onPressOutside}
    >
      <FormField
        ref={nameRef}
        label="Name"
        autoFocus
        value={rename.name}
        errorMessage={rename.nameProblem}
        onChangeText={rename.onNameChange}
        onSubmitEditing={rename.onSave}
      />
      <FormErrorMessage message={rename.problem} nativeID="rename-view-problem" />
    </Dialog>
  );
}
