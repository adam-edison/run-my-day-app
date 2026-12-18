import type { StepListBarProps } from '../step-list-bar.domain';
import { StepInsertBar } from './StepInsertBar.component';
import { StepSelectionBar } from './StepSelectionBar.component';
import { TaskEditorBar } from './TaskEditorBar.component';

export function StepListBar(props: StepListBarProps) {
  const { actions } = props;
  if (props.isSelecting) {
    return (
      <StepSelectionBar
        undoControls={props.undoControls}
        selectedSteps={props.selectedSteps}
        selectedGroupCount={props.selectedGroupCount}
        stepCount={props.stepCount}
        copiedStepCount={props.copiedStepCount}
        canEdit={props.canEdit}
        onSelectAll={actions.selectAll}
        onSelectNone={actions.selectNone}
        onCopy={actions.copySteps}
        onDelete={props.onDelete}
        onPaste={actions.pasteSteps}
        onGroup={actions.groupSelectedSteps}
        onUngroup={actions.ungroupSelectedGroups}
        onDone={actions.stopSelecting}
      />
    );
  }
  if (props.isInserting) {
    return <StepInsertBar onCancel={actions.stopInserting} />;
  }
  return (
    <TaskEditorBar
      undoControls={props.undoControls}
      canEdit={props.canEditSteps}
      onAddStep={actions.addStep}
      onAddGroup={actions.addGroup}
      onInsert={actions.startInserting}
      onSelect={actions.startSelecting}
    />
  );
}
