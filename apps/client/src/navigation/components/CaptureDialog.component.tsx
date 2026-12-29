import { BlockAddForm } from '../../block/components/BlockAddForm.component';
import { useBlockCapture } from '../../block/hooks/use-block-capture.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { RoutineAddForm } from '../../routine/components/RoutineAddForm.component';
import { useRoutineCapture } from '../../routine/hooks/use-routine-capture.hook';
import { QuickAddForm } from '../../task/components/QuickAddForm.component';
import { StepAddForm } from '../../task/components/StepAddForm.component';
import { useNewStepDraft } from '../../task/hooks/use-new-step-draft.hook';
import { useTaskCapture } from '../../task/hooks/use-task-capture.hook';
import type { StepKind } from '../../task/step-adder.domain';
import { toCaptureKinds } from '../capture-kinds.helpers';
import type { CaptureDialogProps, CaptureKind } from '../capture.domain';
import { CaptureKindTabs } from './CaptureKindTabs.component';

const titles: Record<CaptureKind, string> = {
  step: 'Add a step',
  group: 'Add a step group',
  task: 'Add a task',
  routine: 'Add a routine',
  block: 'Add a block',
};

export function CaptureDialog({
  isOpen,
  chosenKind,
  viewValues,
  stepAdder,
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
  const block = useBlockCapture({
    onCaptured: item => onCaptured('block', item),
    onUnconfirmed,
  });
  const newStep = useNewStepDraft();
  const kinds = toCaptureKinds(stepAdder);
  const kind = kinds.find(candidate => candidate === chosenKind) ?? kinds[0] ?? 'task';
  const isSaving = task.isSaving || routine.isSaving || block.isSaving;

  return (
    <Dialog
      title={titles[kind]}
      isOpen={isOpen}
      isDismissible={!isSaving}
      isHeaderHidden
      isUnpadded
      isNearTop
      onClose={onClose}
    >
      <CaptureKindTabs
        kinds={kinds}
        kind={kind}
        canChoose={!isSaving}
        onChoose={nextKind => {
          if (isStepKind(kind) && nextKind === 'task') {
            task.newTask.changeTitle(newStep.draft.title);
            newStep.change({ title: '' });
          } else if (kind === 'task' && isStepKind(nextKind)) {
            newStep.change({ title: task.draft.title });
            task.newTask.changeTitle('');
          }

          onChooseKind(nextKind);
        }}
      />
      {kind === 'task' && (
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
          onChangeCategory={task.newTask.changeCategory}
          onChangeTags={task.newTask.changeTags}
          onClear={task.newTask.discard}
          onAdd={() => task.submitTask(false)}
          onAddAndOpen={() => task.submitTask(true)}
        />
      )}
      {kind === 'routine' && (
        <RoutineAddForm
          isShown={isOpen}
          name={routine.name}
          nameError={routine.nameError}
          saveError={routine.saveError}
          isSaving={routine.isSaving}
          onChangeName={routine.changeName}
          onClear={() => routine.changeName('')}
          onAdd={() => routine.submit(false)}
          onAddAndOpen={() => routine.submit(true)}
        />
      )}
      {kind === 'block' && (
        <BlockAddForm
          isShown={isOpen}
          name={block.name}
          nameError={block.nameError}
          saveError={block.saveError}
          isSaving={block.isSaving}
          onChangeName={block.changeName}
          onClear={() => block.changeName('')}
          onAdd={() => block.submit(false)}
          onAddAndOpen={() => block.submit(true)}
        />
      )}
      {isStepKind(kind) && (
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

function isStepKind(kind: CaptureKind): kind is StepKind {
  return kind === 'step' || kind === 'group';
}
