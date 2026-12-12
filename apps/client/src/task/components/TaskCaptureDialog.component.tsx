import { Dialog } from '../../layout/components/Dialog.component';
import { useTaskCapture } from '../hooks/use-task-capture.hook';
import type { TaskCaptureDialogProps } from '../task.domain';
import { CAPTURE_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';
import { AddTaskForm } from './AddTaskForm.component';

export function TaskCaptureDialog({ onClose }: TaskCaptureDialogProps) {
  const { state, changeTitle, submitTask, openTasks } = useTaskCapture(onClose);
  const isSaving = state.phase === 'saving';

  return (
    <Dialog
      title="Capture a task"
      isOpen
      isDismissible={!isSaving}
      onClose={isSaving ? () => undefined : onClose}
    >
      <AddTaskForm
        title={state.title}
        titleError={state.titleError}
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
        autoFocus
        onChangeTitle={changeTitle}
        onSubmitTask={submitTask}
      />
    </Dialog>
  );
}
