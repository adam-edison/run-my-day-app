import { type ComponentRef, useRef } from 'react';
import type { TextInput } from 'react-native';

import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { LabelDialogsProps } from '../label.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { LabelColorPicker } from './LabelColorPicker.component';

export function LabelDialogs({
  draft,
  kind,
  draftProblem,
  isSaving,
  onChangeDraft,
  onSaveDraft,
  onCloseDraft,
  isDeleteOpen,
  deleteDetail,
  deleteProblem,
  isDeleting,
  onConfirmDelete,
  onCloseDelete,
  onDismiss,
}: LabelDialogsProps) {
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { one } = LABEL_KIND_TEXTS[kind];
  const isNew = draft?.id === null;

  return (
    <>
      <Dialog
        title={`${isNew ? 'New' : 'Edit'} ${one}`}
        isOpen={draft !== null}
        isDismissible={!isSaving}
        isNearTop
        onShow={() => nameRef.current?.focus()}
        onDismiss={onDismiss}
        onClose={onCloseDraft}
      >
        <FormField
          ref={nameRef}
          label="Name"
          isLabelShown={false}
          placeholder="Name"
          autoFocus
          value={draft?.name ?? ''}
          errorMessage={draftProblem}
          onChangeText={name => onChangeDraft({ name })}
          onSubmitEditing={onSaveDraft}
        />
        {draft !== null && (
          <LabelColorPicker
            color={draft.color}
            isDisabled={isSaving}
            onChoose={color => onChangeDraft({ color })}
          />
        )}
        <SubmitButton title="Save" busyTitle="Saving…" isBusy={isSaving} onPress={onSaveDraft} />
      </Dialog>
      <DeleteConfirmation
        title={`Delete this ${one}?`}
        detail={deleteDetail}
        isOpen={isDeleteOpen}
        isDeleting={isDeleting}
        problem={deleteProblem}
        onConfirm={onConfirmDelete}
        onCancel={onCloseDelete}
        onDismiss={onDismiss}
      />
    </>
  );
}
