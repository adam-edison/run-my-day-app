import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { QuickAddFormProps } from '../quick-add.domain';
import { AddFormFrame } from './AddFormFrame.component';
import { DueChips } from './DueChips.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { PriorityChip } from './PriorityChip.component';

export function QuickAddForm({
  draft,
  dueError,
  saveError,
  isSaving,
  calendarSettings,
  onChangeStatus,
  onChangePriority,
  onChangeDue,
  ...frameProps
}: QuickAddFormProps) {
  const canChoose = !isSaving;

  return (
    <AddFormFrame
      {...frameProps}
      label="Add a task"
      fieldLabel="Task title"
      placeholder="Name a task"
      addLabel="Add task"
      title={draft.title}
      isSaving={isSaving}
      footer={
        <>
          <FormErrorMessage message={dueError} />
          <SaveStatus
            isSaving={isSaving}
            savingMessage="Adding task…"
            saveError={saveError}
            unconfirmedSave={null}
          />
        </>
      }
    >
      <DueChips
        due={draft.due}
        repeat={draft.repeat}
        canChoose={canChoose}
        calendarSettings={calendarSettings}
        onChangeDue={onChangeDue}
      />
      <NewTaskStatusChip
        status={draft.status}
        canChoose={canChoose}
        onChangeStatus={onChangeStatus}
      />
      <PriorityChip
        priority={draft.priority}
        canChoose={canChoose}
        onChangePriority={onChangePriority}
      />
    </AddFormFrame>
  );
}
