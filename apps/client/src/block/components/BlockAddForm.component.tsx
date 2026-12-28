import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { NameAddFormProps } from '../../form/name-capture.domain';

export function BlockAddForm({
  isShown,
  name,
  nameError,
  saveError,
  isSaving,
  onChangeName,
  onClear,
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
      footer={
        <SaveStatus isSaving={isSaving} savingMessage="Adding block…" saveError={saveError} />
      }
      onChangeTitle={onChangeName}
      onClear={onClear}
      onAdd={onAdd}
      onAddAndOpen={onAddAndOpen}
    />
  );
}
