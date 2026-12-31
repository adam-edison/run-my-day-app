import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { NameAddFormProps } from '../../form/name-capture.domain';

export function BlockAddForm({
  isShown,
  name,
  nameError,
  saveError,
  isSaving,
  addedName,
  onChangeName,
  onClose,
  onAdd,
  onAddAndOpen,
}: NameAddFormProps) {
  return (
    <AddFormFrame
      fieldLabel="Block name"
      placeholder="Name a block"
      addLabel="Add block"
      isShown={isShown}
      title={name}
      titleError={nameError}
      isSaving={isSaving}
      addedName={addedName}
      footer={
        <SaveStatus isSaving={isSaving} savingMessage="Adding block…" saveError={saveError} />
      }
      onChangeTitle={onChangeName}
      onClose={onClose}
      onAdd={onAdd}
      onAddAndOpen={onAddAndOpen}
    />
  );
}
