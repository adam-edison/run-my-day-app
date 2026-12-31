import type { RoundCounts } from '../task/step-loops.domain';
import { toLoopProgressText, toRoundCounts } from '../task/step-loops.helpers';
import { toGroupPath } from '../task/step-tree.helpers';
import type { StepDraft, StepGroupDraft, StepItem, StepPlace } from './step-draft.domain';
import { toItemKey, toStepItems } from './step-items.helpers';
import type {
  StepInsertRow,
  StepListDraft,
  StepListGapRow,
  StepListRow,
  StepListRowsInput,
  StepListStepRow,
} from './step-list-rows.domain';
import { toGroupEndKey } from './step-moves.helpers';

export function toStepListRows(draft: StepListDraft, openGroupKeys: string[]): StepListRow[] {
  const input = { draft, openGroupKeys, outerGroupKeys: [] };
  const rows = toStepItems(draft).flatMap(item => toItemRows(item, input));
  return withStripes(rows);
}

export function toStepInsertRows(draft: StepListDraft, openGroupKeys: string[]): StepInsertRow[] {
  const items = toStepItems(draft);
  const rows = toStepListRows(draft, openGroupKeys);
  return toRowsWithGaps(items, rows, null);
}

export function toItemName(item: StepItem): string {
  const name = item.type === 'group' ? item.group.name.trim() : item.step.title.trim();
  return name || (item.type === 'group' ? 'the selected group' : 'the selected step');
}

export function toDefaultOpenGroupKeys(
  { groups, steps }: StepListDraft,
  { knownGroupKeys, shownStepKey }: { knownGroupKeys: string[]; shownStepKey: string | null }
): string[] {
  const shownStep = steps.find(step => step.key === shownStepKey);
  const identified = groups.map(group => ({ ...group, id: group.key }));
  const shownGroupKeys = toGroupPath(shownStep?.groupId, identified).map(group => group.key);
  const keys = groups.map(group => group.key);
  return keys.filter(key => shownGroupKeys.includes(key) || !knownGroupKeys.includes(key));
}

function toItemRows(item: StepItem, input: StepListRowsInput): StepListRow[] {
  const { draft, openGroupKeys, outerGroupKeys } = input;

  if (item.type === 'step') {
    return [toStepRow(draft, item.step, outerGroupKeys)];
  }

  const { group, items } = item;
  const isOpen = openGroupKeys.includes(group.key);
  const header: StepListRow = {
    type: 'group',
    key: group.key,
    isStriped: false,
    outerGroupKeys,
    group,
    isOpen,
  };

  if (!isOpen) {
    return [header];
  }

  const inner = { ...input, outerGroupKeys: [...outerGroupKeys, group.key] };
  const end: StepListRow = {
    type: 'groupEnd',
    key: toGroupEndKey(group.key),
    isStriped: false,
    outerGroupKeys,
    groupKey: group.key,
    isGroupEmpty: items.length === 0,
  };
  return [header, ...items.flatMap(innerItem => toItemRows(innerItem, inner)), end];
}

function withStripes(rows: StepListRow[]): StepListRow[] {
  const fullRows = rows.filter(isFullRow);
  return rows.map((row, index) => {
    const shownRow = isFullRow(row) ? row : rows[index - 1];
    const position = fullRows.findIndex(fullRow => fullRow === shownRow);
    return { ...row, isStriped: position % 2 === 1 };
  });
}

function isFullRow(row: StepListRow): boolean {
  return row.type !== 'groupEnd' || row.isGroupEmpty;
}

function toStepRow(
  { groups, steps }: StepListDraft,
  step: StepDraft,
  outerGroupKeys: string[]
): StepListStepRow {
  const identified = groups.map(group => ({ ...group, id: group.key }));
  const counts = toRoundCounts(step.groupId, identified);
  return {
    type: 'step',
    key: step.key,
    isStriped: false,
    outerGroupKeys,
    step,
    index: steps.findIndex(candidate => candidate.key === step.key),
    loopsText: toLoopsText(step, counts),
    isWaiting: step.waitForDone && step.runsInBackground !== true,
  };
}

function toLoopsText(step: StepDraft, counts: RoundCounts): string {
  const loopCountText = step.loopCount > 1 ? String(step.loopCount) : '';
  return toLoopProgressText(step, counts) || loopCountText;
}

function toRowsWithGaps(
  items: StepItem[],
  rows: StepListRow[],
  group: StepGroupDraft | null
): StepInsertRow[] {
  const groupKey = group?.key ?? null;
  const groupName = toGroupName(group?.name ?? '');
  const inGroup = group === null ? '' : ` in ${groupName}`;
  const itemRows = items.flatMap((item, index): StepInsertRow[] => {
    const key = toItemKey(item);
    const [row] = rows.filter(candidate => candidate.key === key);

    if (row === undefined) {
      return [];
    }

    const name = row.type === 'group' ? toGroupName(row.group.name) : toRowName(row);
    const gap = toGap({ groupKey, index }, `Insert${inGroup} before ${name}`);

    if (item.type === 'step' || row.type !== 'group' || !row.isOpen) {
      return [gap, row];
    }

    const endKey = toGroupEndKey(key);
    const end = rows.filter(candidate => candidate.key === endKey);
    return [gap, row, ...toRowsWithGaps(item.items, rows, item.group), ...end];
  });
  const endLabel = group === null ? 'Insert at the end' : `Insert at the end of ${groupName}`;
  return [...itemRows, toGap({ groupKey, index: items.length }, endLabel)];
}

function toGap(place: StepPlace, label: string): StepListGapRow {
  return { type: 'gap', key: `gap:${place.groupKey ?? ''}:${place.index}`, place, label };
}

function toRowName(row: StepListRow): string {
  return row.type === 'step' ? row.step.title.trim() || `Step ${row.index + 1}` : '';
}

function toGroupName(name: string): string {
  return `the group ${name.trim()}`.trim();
}
