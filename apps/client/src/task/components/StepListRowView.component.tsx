import { groupEndHeights, type StepListRowViewProps } from '../step-list-row.domain';
import { StepGroupEnd } from './StepGroupEnd.component';
import { StepGroupRow } from './StepGroupRow.component';
import { StepRow } from './StepRow.component';

export function StepListRowView({ row, list }: StepListRowViewProps) {
  if (row.type === 'step') {
    return <StepRow row={row} list={list} />;
  }

  if (row.type === 'group') {
    return <StepGroupRow row={row} list={list} />;
  }

  const { dragged, mode } = list;
  const isTaken = dragged?.target?.groupKey === row.groupKey;
  const editingHeight = dragged !== null ? groupEndHeights.dragging : groupEndHeights.idle;
  const height = mode === 'inserting' ? groupEndHeights.inserting : editingHeight;
  return <StepGroupEnd row={row} mode={mode} height={height} isTaken={isTaken} />;
}
