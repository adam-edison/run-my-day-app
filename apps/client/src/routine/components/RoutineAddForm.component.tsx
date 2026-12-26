import { AddFormFrame } from '../../form/components/AddFormFrame.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { RoutineAddFormProps } from '../routine.domain';

export function RoutineAddForm({
  isShown,
  name,
  nameError,
  saveError,
  isSaving,
  onChangeName,
  onClear,
  onAdd,
  onAddAndOpen,
}: RoutineAddFormProps) {
  return (
    <AddFormFrame
      label="Add a routine"
      fieldLabel="Routine name"
      placeholder="Name a routine"
      addLabel="Add routine"
      isShown={isShown}
      title={name}
      titleError={nameError}
      isSaving={isSaving}
      footer={
        <SaveStatus isSaving={isSaving} savingMessage="Adding routine…" saveError={saveError} />
      }
      onChangeTitle={onChangeName}
      onClear={onClear}
      onAdd={onAdd}
      onAddAndOpen={onAddAndOpen}
    />
  );
}
