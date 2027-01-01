import { BlockAddForm } from '../../block/components/BlockAddForm.component';
import { useBlockCapture } from '../../block/hooks/use-block-capture.hook';
import { useAddedName } from '../../form/hooks/use-added-name.hook';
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
  onStepAdded,
  onUnconfirmed,
}: CaptureDialogProps) {
  const added = useAddedName(isOpen);
  const task = useTaskCapture({
    isOpen,
    added,
    viewValues,
    onCaptured: item => onCaptured('task', item),
    onUnconfirmed,
  });
  const routine = useRoutineCapture({
    added,
    onCaptured: item => onCaptured('routine', item),
    onUnconfirmed,
  });
  const block = useBlockCapture({
    added,
    onCaptured: item => onCaptured('block', item),
    onUnconfirmed,
  });
  const newStep = useNewStepDraft({ isOpen, added, stepAdder, onAdded: onStepAdded, onClose });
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
          addedName={added.name}
          calendarSettings={task.calendarSettings}
          onChangeTitle={task.newTask.changeTitle}
          onChangeStatus={task.newTask.changeStatus}
          onChangePriority={task.newTask.changePriority}
          onChangeDue={task.newTask.changeDue}
          onChangeCategory={task.newTask.changeCategory}
          onChangeTags={task.newTask.changeTags}
          onClose={() => {
            task.newTask.discard();
            onClose();
          }}
          onAdd={() => task.submitTask('stay')}
          onAddAndOpen={() => task.submitTask('open')}
        />
      )}
      {kind === 'routine' && (
        <RoutineAddForm
          isShown={isOpen}
          name={routine.name}
          nameError={routine.nameError}
          saveError={routine.saveError}
          isSaving={routine.isSaving}
          addedName={added.name}
          onChangeName={routine.changeName}
          onClose={() => {
            routine.changeName('');
            onClose();
          }}
          onAdd={() => routine.submit('stay')}
          onAddAndOpen={() => routine.submit('open')}
        />
      )}
      {kind === 'block' && (
        <BlockAddForm
          isShown={isOpen}
          name={block.name}
          nameError={block.nameError}
          saveError={block.saveError}
          isSaving={block.isSaving}
          addedName={added.name}
          onChangeName={block.changeName}
          onClose={() => {
            block.changeName('');
            onClose();
          }}
          onAdd={() => block.submit('stay')}
          onAddAndOpen={() => block.submit('open')}
        />
      )}
      {isStepKind(kind) && (
        <StepAddForm
          key={kind}
          kind={kind}
          isShown={isOpen}
          draft={newStep.draft}
          addError={newStep.addError}
          addedName={added.name}
          onChange={newStep.change}
          onClose={() => {
            newStep.discard();
            onClose();
          }}
          onAdd={afterAdd => newStep.add(kind, afterAdd)}
        />
      )}
    </Dialog>
  );
}

function isStepKind(kind: CaptureKind): kind is StepKind {
  return kind === 'step' || kind === 'group';
}
