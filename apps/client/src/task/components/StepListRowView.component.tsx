import { groupEndHeights, type StepListRowViewProps } from '../step-list-row.domain';
import { StepGroupEnd } from './StepGroupEnd.component';
import { StepGroupRow } from './StepGroupRow.component';
import { StepRow } from './StepRow.component';

export function StepListRowView({ row, list, isDragging = false }: StepListRowViewProps) {
  if (row.type === 'step') {
    return <StepRow row={row} list={list} />;
  }

  if (row.type === 'group') {
    return <StepGroupRow row={row} list={list} />;
  }

  const editingHeight = isDragging ? groupEndHeights.dragging : groupEndHeights.idle;
  const height = list.mode === 'inserting' ? groupEndHeights.inserting : editingHeight;
  return <StepGroupEnd row={row} mode={list.mode} height={height} />;
}
