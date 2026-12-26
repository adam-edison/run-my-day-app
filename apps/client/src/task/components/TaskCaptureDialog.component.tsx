import { Dialog } from '../../layout/components/Dialog.component';
import { useTaskCapture } from '../hooks/use-task-capture.hook';
import type { TaskCaptureDialogProps } from '../task.domain';
import { TASK_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';
import { QuickAddForm } from './QuickAddForm.component';

export function TaskCaptureDialog({ onClose, ...captureProps }: TaskCaptureDialogProps) {
  const capture = useTaskCapture(captureProps);
  const { newTask, isSaving } = capture;

  return (
    <Dialog
      title="Capture a task"
      isOpen={captureProps.isOpen}
      isDismissible={!isSaving}
      isHeaderHidden
      isNearTop
      onClose={onClose}
    >
      <QuickAddForm
        isShown={captureProps.isOpen}
        draft={capture.draft}
        titleError={capture.titleError}
        dueError={capture.dueError}
        saveError={
          capture.isSaveUnconfirmed
            ? TASK_UNCONFIRMED_MESSAGE
            : toTaskSaveError(capture.saveRejection)
        }
        isSaving={isSaving}
        calendarSettings={capture.calendarSettings}
        onChangeTitle={newTask.changeTitle}
        onChangeStatus={newTask.changeStatus}
        onChangePriority={newTask.changePriority}
        onChangeDue={newTask.changeDue}
        onClear={newTask.discard}
        onAdd={() => capture.submitTask(false)}
        onAddAndOpen={() => capture.submitTask(true)}
      />
    </Dialog>
  );
}
