import { Dialog } from '../../layout/components/Dialog.component';
import { useAddKind } from '../hooks/use-add-kind.hook';
import { useNewStepDraft } from '../hooks/use-new-step-draft.hook';
import { useTaskCapture } from '../hooks/use-task-capture.hook';
import type { TaskCaptureDialogProps } from '../task.domain';
import { TASK_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';
import { AddKindTabs } from './AddKindTabs.component';
import { QuickAddForm } from './QuickAddForm.component';
import { StepAddForm } from './StepAddForm.component';

const dialogTitles = {
  step: 'Add a step',
  group: 'Add a step group',
  task: 'Capture a task',
};

export function TaskCaptureDialog({ stepAdder, onClose, ...captureProps }: TaskCaptureDialogProps) {
  const { isOpen } = captureProps;
  const capture = useTaskCapture(captureProps);
  const newStep = useNewStepDraft();
  const { kinds, kind, chooseKind } = useAddKind(stepAdder, isOpen);
  const { newTask, isSaving } = capture;

  return (
    <Dialog
      title={dialogTitles[kind]}
      isOpen={isOpen}
      isDismissible={!isSaving}
      isHeaderHidden
      isNearTop
      onClose={onClose}
    >
      {stepAdder !== null && !isSaving && (
        <AddKindTabs
          kinds={kinds}
          kind={kind}
          onChooseKind={nextKind => {
            if (kind !== 'task' && nextKind === 'task') {
              newTask.changeTitle(newStep.draft.title);
              newStep.change({ title: '' });
            } else if (kind === 'task' && nextKind !== 'task') {
              newStep.change({ title: capture.draft.title });
              newTask.changeTitle('');
            }

            chooseKind(nextKind);
          }}
        />
      )}
      {kind === 'task' ? (
        <QuickAddForm
          isShown={isOpen}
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
      ) : (
        <StepAddForm
          key={kind}
          kind={kind}
          isShown={isOpen}
          draft={newStep.draft}
          onChange={newStep.change}
          onClear={newStep.discard}
          onAdd={isEditorWanted => {
            stepAdder?.onAdd({ kind, ...newStep.draft }, isEditorWanted);
            newStep.discard();
            onClose();
          }}
        />
      )}
    </Dialog>
  );
}
