import { RowDragHandle } from '../../form/components/RowDragHandle.component';
import { RowSelectToggle } from '../../form/components/RowSelectToggle.component';
import type { StepRowLeadProps } from '../step.domain';
import { StepDoneCheckbox } from './StepDoneCheckbox.component';

export function StepRowLead({
  name,
  step,
  canMarkDone,
  height,
  isSelected,
  onToggleSelected,
  onOpenTimeSpent,
  isSortable,
}: StepRowLeadProps) {
  if (onToggleSelected !== null) {
    return (
      <RowSelectToggle
        name={name}
        isSelected={isSelected}
        height={height}
        onToggle={() => onToggleSelected(step.key)}
      />
    );
  }

  return (
    <>
      <RowDragHandle
        name={name}
        height={height}
        isDraggable={step.status !== 'done'}
        isSortable={isSortable}
      />
      <StepDoneCheckbox
        name={name}
        isDone={step.status === 'done'}
        canMarkDone={canMarkDone}
        height={height}
        onPress={() => onOpenTimeSpent(step.key)}
      />
    </>
  );
}
