import { isMoveAllowed, type StepListRow } from '@run-my-day/core/task-editor';

import type { DropGroup, DropRow, RowDrag } from './step-drop.domain';
import {
  emptyGroupHeight,
  groupEndHeights,
  stepRowHeight,
  type StepListDraft,
} from './step-list-row.domain';

export function toRowDrag(rows: StepListRow[], draft: StepListDraft, key: string): RowDrag {
  const hiddenRows = rows.filter(row => isInGroup(row, key));
  const otherRows = rows.filter(row => row.key !== key && !hiddenRows.includes(row));
  return {
    key,
    startIndex: rows.findIndex(row => row.key === key),
    others: otherRows.map(row => toDropRow(row, groupKeys => toDropGroup(draft, key, groupKeys))),
    hiddenKeys: hiddenRows.map(row => row.key),
  };
}

function toDropGroup(draft: StepListDraft, key: string, groupKeys: string[]): DropGroup {
  const groupKey = groupKeys.at(-1) ?? null;
  const isAllowed = isMoveAllowed(draft, key, { groupKey, index: 0 });
  return { groupKey, level: groupKeys.length, isAllowed };
}

function isInGroup(row: StepListRow, groupKey: string): boolean {
  const isOwnEnd = row.type === 'groupEnd' && row.groupKey === groupKey;
  return isOwnEnd || row.outerGroupKeys.includes(groupKey);
}

function toDropRow(row: StepListRow, toGroup: (groupKeys: string[]) => DropGroup): DropRow {
  const { key, type, outerGroupKeys } = row;

  if (type === 'step') {
    const outside = toGroup(outerGroupKeys);
    const passDistance = stepRowHeight / 2;
    return { key, height: stepRowHeight, space: 0, passDistance, outside, inside: null };
  }

  if (type === 'groupEnd') {
    const outside = toGroup([...outerGroupKeys, row.groupKey]);
    const height = row.isGroupEmpty ? emptyGroupHeight : groupEndHeights.dragging;
    const space = row.isGroupEmpty ? 0 : groupEndHeights.dragging - groupEndHeights.idle;
    return { key, height, space, passDistance: 0, outside, inside: null };
  }

  const space = row.isOpen ? 0 : groupEndHeights.dragging;
  return {
    key,
    height: stepRowHeight + space,
    space,
    passDistance: 0,
    outside: toGroup(outerGroupKeys),
    inside: { ...toGroup([...outerGroupKeys, key]), isOpen: row.isOpen },
  };
}
