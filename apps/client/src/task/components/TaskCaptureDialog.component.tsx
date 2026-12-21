import { Dialog } from '../../layout/components/Dialog.component';
import { useTaskCapture } from '../hooks/use-task-capture.hook';
import type { TaskCaptureDialogProps } from '../task.domain';
import { CAPTURE_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';
import { QuickAddForm } from './QuickAddForm.component';

export function TaskCaptureDialog({ onClose, onCaptured }: TaskCaptureDialogProps) {
  const { state, newTask, calendarSettings, submitTask, openTasks } = useTaskCapture(onCaptured);
  const isSaving = state.phase === 'saving';

  return (
    <Dialog
      title="Capture a task"
      isOpen
      isDismissible={!isSaving}
      isHeaderHidden
      onClose={isSaving ? () => undefined : onClose}
    >
      <QuickAddForm
        draft={state.draft}
        titleError={state.titleError}
        dueError={state.dueError}
        saveError={toTaskSaveError(state.saveRejection)}
        canAddTask={state.phase === 'ready'}
        isSaving={isSaving}
        unconfirmedSave={
          state.phase === 'saveUnconfirmed'
            ? {
                message: CAPTURE_UNCONFIRMED_MESSAGE,
                actionTitle: 'Open Tasks',
                onAction: openTasks,
              }
            : null
        }
        calendarSettings={calendarSettings}
        autoFocus
        onChangeTitle={newTask.changeTitle}
        onChangeStatus={newTask.changeStatus}
        onChangePriority={newTask.changePriority}
        onChangeDue={newTask.changeDue}
        onAddTask={submitTask}
        closeLabel="Close"
        onClose={onClose}
      />
    </Dialog>
  );
}
