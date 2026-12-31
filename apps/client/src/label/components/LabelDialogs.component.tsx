import { type ComponentRef, useRef } from 'react';
import type { TextInput } from 'react-native';

import { AddedMessage } from '../../form/components/AddedMessage.component';
import { DeleteConfirmation } from '../../form/components/DeleteConfirmation.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import type { LabelDialogsProps } from '../label.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { LabelColorPicker } from './LabelColorPicker.component';

export function LabelDialogs({
  draft,
  kind,
  draftProblem,
  isSaving,
  addedName,
  onChangeDraft,
  onSaveDraft,
  onCloseDraft,
  isDeleteOpen,
  deleteDetail,
  deleteProblem,
  isDeleting,
  onConfirmDelete,
  onCloseDelete,
}: LabelDialogsProps) {
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { one } = LABEL_KIND_TEXTS[kind];
  const isNew = draft?.id === null;
  const enterProps = useEnterKey(() => {
    if (!isSaving) {
      onSaveDraft();
    }
  });

  return (
    <>
      <Dialog
        title={`${isNew ? 'New' : 'Edit'} ${one}`}
        isOpen={draft !== null}
        isDismissible={!isSaving}
        isNearTop
        onShow={() => nameRef.current?.focus()}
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
          {...enterProps}
        />
        {draft !== null && (
          <LabelColorPicker
            color={draft.color}
            isDisabled={isSaving}
            onChoose={color => onChangeDraft({ color })}
          />
        )}
        <AddedMessage name={addedName} />
        <SubmitButton
          title="Save"
          busyTitle="Saving…"
          isBusy={isSaving}
          onPress={() => {
            onSaveDraft();
            nameRef.current?.focus();
          }}
        />
      </Dialog>
      <DeleteConfirmation
        title={`Delete this ${one}?`}
        detail={deleteDetail}
        isOpen={isDeleteOpen}
        isDeleting={isDeleting}
        problem={deleteProblem}
        onConfirm={onConfirmDelete}
        onCancel={onCloseDelete}
      />
    </>
  );
}
