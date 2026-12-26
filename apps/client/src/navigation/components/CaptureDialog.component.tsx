import { Dialog } from '../../layout/components/Dialog.component';
import { RoutineAddForm } from '../../routine/components/RoutineAddForm.component';
import { useRoutineCapture } from '../../routine/hooks/use-routine-capture.hook';
import { QuickAddForm } from '../../task/components/QuickAddForm.component';
import { useTaskCapture } from '../../task/hooks/use-task-capture.hook';
import type { CaptureDialogProps, CaptureKind } from '../capture.domain';
import { CaptureKindTabs } from './CaptureKindTabs.component';

const titles: Record<CaptureKind, string> = { task: 'Add a task', routine: 'Add a routine' };

export function CaptureDialog({
  isOpen,
  kind,
  viewValues,
  onChooseKind,
  onClose,
  onCaptured,
  onUnconfirmed,
}: CaptureDialogProps) {
  const task = useTaskCapture({
    isOpen,
    viewValues,
    onCaptured: item => onCaptured('task', item),
    onUnconfirmed,
  });
  const routine = useRoutineCapture({
    onCaptured: item => onCaptured('routine', item),
    onUnconfirmed,
  });
  const isSaving = task.isSaving || routine.isSaving;

  return (
    <Dialog
      title={titles[kind]}
      isOpen={isOpen}
      isDismissible={!isSaving}
      isHeaderHidden
      isNearTop
      onClose={onClose}
    >
      <CaptureKindTabs kind={kind} canChoose={!isSaving} onChoose={onChooseKind} />
      {kind === 'task' ? (
        <QuickAddForm
          isShown={isOpen}
          draft={task.draft}
          titleError={task.titleError}
          dueError={task.dueError}
          saveError={task.saveError}
          isSaving={task.isSaving}
          calendarSettings={task.calendarSettings}
          onChangeTitle={task.newTask.changeTitle}
          onChangeStatus={task.newTask.changeStatus}
          onChangePriority={task.newTask.changePriority}
          onChangeDue={task.newTask.changeDue}
          onClear={task.newTask.discard}
          onAdd={() => task.submitTask(false)}
          onAddAndOpen={() => task.submitTask(true)}
        />
      ) : (
        <RoutineAddForm
          isShown={isOpen}
          name={routine.name}
          nameError={routine.nameError}
          saveError={routine.saveError}
          isSaving={routine.isSaving}
          onChangeName={routine.changeName}
          onClear={() => routine.changeName('')}
          onAdd={() => routine.submitRoutine(false)}
          onAddAndOpen={() => routine.submitRoutine(true)}
        />
      )}
    </Dialog>
  );
}
