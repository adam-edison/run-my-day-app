import { type ComponentRef, useRef } from 'react';
import type { TextInput } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { RenameSoundDialogProps } from '../own-sound-page.domain';

export function RenameSoundDialog({
  isOpen,
  name,
  problem,
  onChangeName,
  onSave,
  onClose,
}: RenameSoundDialogProps) {
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <Dialog
      title="Name of the sound"
      isOpen={isOpen}
      onShow={() => nameRef.current?.focus()}
      onClose={onClose}
    >
      <FormField
        ref={nameRef}
        label="Name of the sound"
        isLabelShown={false}
        autoFocus
        value={name}
        errorMessage={problem}
        onChangeText={onChangeName}
        onSubmitEditing={() => void onSave()}
      />
      <SubmitButton title="Save" busyTitle="Saving…" isBusy={false} onPress={() => void onSave()} />
    </Dialog>
  );
}
