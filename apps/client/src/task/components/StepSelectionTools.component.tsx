import {
  isGroupingAllowed,
  isPasteAllowed,
  toCopiedItems,
  toGroupDeleteMessage,
  type StepPastePosition,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';

import type { StepSelectionToolsProps } from '../step-list-bar.domain';
import { GroupDeleteConfirmation } from './GroupDeleteConfirmation.component';
import { StepSelectionBar } from './StepSelectionBar.component';

export function StepSelectionTools({
  groups,
  steps,
  selectedKeys,
  canEdit,
  stepActions,
  undoControls,
}: StepSelectionToolsProps) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const { copiedItems } = stepActions;
  const draft = { groups, steps };
  const deleteMessage = toGroupDeleteMessage(groups, steps, selectedKeys);
  const selection = {
    steps: steps.filter(step => selectedKeys.includes(step.key)),
    items: toCopiedItems(draft, selectedKeys),
    groupCount: groups.filter(group => selectedKeys.includes(group.key)).length,
    isAllSelected: selectedKeys.length === steps.length + groups.length,
    isGroupingAllowed: isGroupingAllowed(draft, selectedKeys),
    isPasteAllowed: (position: StepPastePosition) => isPasteAllowed(draft, copiedItems, position),
  };

  return (
    <>
      <StepSelectionBar
        undoControls={undoControls}
        selection={selection}
        copiedItems={copiedItems}
        canEdit={canEdit}
        onSelectAll={stepActions.selectAll}
        onSelectNone={stepActions.selectNone}
        onCopy={stepActions.copySteps}
        onDelete={() =>
          deleteMessage === '' ? stepActions.deleteSelectedSteps() : setIsConfirmingDelete(true)
        }
        onPaste={stepActions.pasteSteps}
        onGroup={stepActions.groupSelectedSteps}
        onUngroup={stepActions.ungroupSelectedGroups}
        onDone={stepActions.stopSelecting}
      />
      <GroupDeleteConfirmation
        message={isConfirmingDelete ? deleteMessage : ''}
        onConfirm={() => {
          setIsConfirmingDelete(false);
          stepActions.deleteSelectedSteps();
        }}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </>
  );
}
