import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { RoutineAddFormProps } from '../routine.domain';

export function RoutineAddForm({
  isShown,
  name,
  nameError,
  saveError,
  isSaving,
  addedName,
  onChangeName,
  onClear,
  onAdd,
  onAddNext,
  onAddAndOpen,
}: RoutineAddFormProps) {
  return (
    <AddFormFrame
      fieldLabel="Routine name"
      placeholder="Name a routine"
      addLabel="Add routine"
      isShown={isShown}
      title={name}
      titleError={nameError}
      isSaving={isSaving}
      addedName={addedName}
      footer={
        <SaveStatus isSaving={isSaving} savingMessage="Adding routine…" saveError={saveError} />
      }
      onChangeTitle={onChangeName}
      onClear={onClear}
      onAdd={onAdd}
      onAddNext={onAddNext}
      onAddAndOpen={onAddAndOpen}
    />
  );
}
