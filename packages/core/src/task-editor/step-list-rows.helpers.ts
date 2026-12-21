import { toLoopProgressText, toRoundCount } from '../task/step-loops.helpers';
import type { StepDraft, StepItem, StepPlace } from './step-draft.domain';
import { toItemKey, toStepItems } from './step-items.helpers';
import type {
  StepInsertRow,
  StepListDraft,
  StepListGapRow,
  StepListRow,
  StepListStepRow,
} from './step-list-rows.domain';
import { toGroupEndKey } from './step-moves.helpers';

export function toStepListRows(draft: StepListDraft, openGroupKeys: string[]): StepListRow[] {
  return toStepItems(draft).flatMap(item => toItemRows(draft, item, openGroupKeys));
}

export function toStepInsertRows(draft: StepListDraft, openGroupKeys: string[]): StepInsertRow[] {
  const items = toStepItems(draft);
  const rows = items.flatMap((item, index): StepInsertRow[] => {
    const label = toOuterGapLabel(draft, item);
    const gap = toGap({ groupKey: null, index }, label);
    const itemRows = toItemRows(draft, item, openGroupKeys);
    return [gap, ...withInnerGaps(itemRows)];
  });
  return [...rows, toGap({ groupKey: null, index: items.length }, 'Insert a step at the end')];
}

export function toItemName(item: StepItem): string {
  const name = item.type === 'group' ? item.group.name.trim() : item.step.title.trim();
  return name || (item.type === 'group' ? 'the selected group' : 'the selected step');
}

export function toDefaultOpenGroupKeys(
  { groups, steps }: StepListDraft,
  { knownGroupKeys, shownStepKey }: { knownGroupKeys: string[]; shownStepKey: string | null }
): string[] {
  const shownGroupKey = steps.find(step => step.key === shownStepKey)?.groupId;
  const keys = groups.map(group => group.key);
  return keys.filter(key => key === shownGroupKey || !knownGroupKeys.includes(key));
}

export function toAllKeys(draft: StepListDraft): string[] {
  const groupKeys = toStepItems(draft)
    .filter(item => item.type === 'group')
    .map(toItemKey);
  return [...groupKeys, ...draft.steps.map(step => step.key)];
}

function toItemRows(draft: StepListDraft, item: StepItem, openGroupKeys: string[]): StepListRow[] {
  if (item.type === 'step') {
    return [toStepRow(draft, item.step)];
  }

  const { group, steps } = item;
  const isOpen = openGroupKeys.includes(group.key);
  const header: StepListRow = { type: 'group', key: group.key, group, isOpen };
  const end: StepListRow = {
    type: 'groupEnd',
    key: toGroupEndKey(group.key),
    groupKey: group.key,
  };
  return isOpen ? [header, ...steps.map(step => toStepRow(draft, step)), end] : [header];
}

function toStepRow({ groups, steps }: StepListDraft, step: StepDraft): StepListStepRow {
  const identified = groups.map(group => ({ ...group, id: group.key }));
  const roundCount = toRoundCount(step.groupId, identified);
  return {
    type: 'step',
    key: step.key,
    step,
    index: steps.findIndex(candidate => candidate.key === step.key),
    groupKey: step.groupId,
    progressText: toLoopProgressText(step, roundCount),
  };
}

function withInnerGaps(rows: StepListRow[]): StepInsertRow[] {
  const [header] = rows;

  if (header?.type !== 'group' || !header.isOpen) {
    return rows;
  }

  const { key, group } = header;
  return rows.flatMap((row, rowIndex): StepInsertRow[] => {
    const place = { groupKey: key, index: rowIndex - 1 };

    if (row.type === 'step') {
      const label = `Insert a step in ${toGroupName(group.name)} before ${toStepName(row)}`;
      return [toGap(place, label), row];
    }

    const label = `Insert a step at the end of ${toGroupName(group.name)}`;
    return row.type === 'groupEnd' ? [toGap(place, label), row] : [row];
  });
}

function toOuterGapLabel(draft: StepListDraft, item: StepItem): string {
  if (item.type === 'group') {
    return `Insert a step before ${toGroupName(item.group.name)}`;
  }

  const row = toStepRow(draft, item.step);
  return `Insert a step before ${toStepName(row)}`;
}

function toGap(place: StepPlace, label: string): StepListGapRow {
  return { type: 'gap', key: `gap:${place.groupKey ?? ''}:${place.index}`, place, label };
}

function toStepName({ step, index }: StepListStepRow): string {
  return step.title.trim() || `Step ${index + 1}`;
}

function toGroupName(name: string): string {
  return `the group ${name.trim()}`.trim();
}
