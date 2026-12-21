import type { StepListItemRowProps } from '../step-list-row.domain';
import { toMoveHandlers } from '../step-move.helpers';
import { StepRow } from './StepRow.component';

export function StepListItemRow({ row, list }: StepListItemRowProps) {
  const { canEditSteps, canMarkDone, isSelecting, isSortable, selectedKeys, stepActions } = list;

  return (
    <StepRow
      step={row.step}
      index={row.index}
      progressText={row.progressText}
      canEdit={canEditSteps}
      canMarkDone={canMarkDone}
      {...list.rowProps}
      {...toMoveHandlers(list, row.key)}
      isSelected={selectedKeys.includes(row.key)}
      onToggleSelected={isSelecting ? stepActions.toggleStep : null}
      isSortable={isSortable}
    />
  );
}
