import { isSamePlaceAndName, joinSameNames } from './label-join.helpers';
import {
  toAncestors,
  toFamilyIds,
  toLabelHeight,
  toLabelLevel,
  toNestedLabels,
} from './label-tree.helpers';
import {
  type Label,
  type LabelChangeResult,
  type LabelIdRequest,
  type LabelRefusal,
  maxTagLevels,
  type MoveLabelRequest,
  type SameNameRule,
  type UpdateLabelRequest,
} from './label.domain';

export function addLabel(labels: Label[], label: Label, rule: SameNameRule): LabelChangeResult {
  const openParent = toOpenLine(labels, label).at(-1);
  const parentId = rule === 'join' ? (openParent?.id ?? null) : label.parentId;

  if (isParentMissing(labels, { ...label, parentId })) {
    return refuse('notFound');
  }

  const added = { ...label, parentId };
  const after = [...labels, added];
  return isTooDeep(after, label.id) ? refuse('tooDeep') : settle(after, added, rule);
}

export function updateLabel(
  labels: Label[],
  { id, name, color }: UpdateLabelRequest,
  rule: SameNameRule
): LabelChangeResult {
  const before = labels.find(label => label.id === id);

  if (before === undefined) {
    return refuse('notFound');
  }

  const updated = { ...before, name: name ?? before.name, color: color ?? before.color };
  const after = labels.map(label => (label.id === id ? updated : label));
  return settle(after, updated, rule);
}

export function moveLabel(
  labels: Label[],
  { id, parentId, afterId }: MoveLabelRequest,
  rule: SameNameRule
): LabelChangeResult {
  const before = labels.find(label => label.id === id);

  if (before === undefined || isParentMissing(labels, { ...before, parentId })) {
    return refuse('notFound');
  }

  if (parentId !== null && toFamilyIds(labels, id).includes(parentId)) {
    return refuse('insideItself');
  }

  const moved = { ...before, parentId };
  const others = labels.filter(label => label.id !== id);
  const place = toPlace(others, moved, afterId);
  const after = [...others.slice(0, place), moved, ...others.slice(place)];
  return isTooDeep(after, id) ? refuse('tooDeep') : settle(after, moved, rule);
}

export function deleteLabel(labels: Label[], { id }: LabelIdRequest): LabelChangeResult {
  const deleted = labels.find(label => label.id === id);

  if (deleted === undefined) {
    return refuse('notFound');
  }

  const { parentId } = deleted;
  const nested = toNestedLabels(labels, id).map(label => ({ ...label, parentId }));
  const others = labels.filter(label => label.parentId !== id);
  const after = others.flatMap(label => (label.id === id ? nested : [label]));
  const joined = joinSameNames(after);
  const replacements = [{ id, newId: null }, ...joined.replacements];
  return { type: 'changed', labels: joined.labels, replacements };
}

function settle(labels: Label[], changed: Label, rule: SameNameRule): LabelChangeResult {
  const others = labels.filter(label => label.id !== changed.id);
  const isTaken = others.some(label => isSamePlaceAndName(label, changed));

  if (isTaken && rule === 'refuse') {
    return refuse('nameTaken');
  }

  const joined = joinSameNames(labels);
  return { type: 'changed', ...joined };
}

function isParentMissing(labels: Label[], { kind, parentId }: Label): boolean {
  const parent = labels.find(label => label.id === parentId);
  const isTagParent = kind === 'tag' && parent?.kind === 'tag';
  return parentId !== null && !isTagParent;
}

function isTooDeep(labels: Label[], id: string): boolean {
  const lowestLevel = toLabelLevel(labels, id) + toLabelHeight(labels, id) - 1;
  return lowestLevel > maxTagLevels;
}

function toOpenLine(labels: Label[], { parentId }: Label): Label[] {
  const parent = labels.find(label => label.id === parentId);
  const line = parent === undefined ? [] : [...toAncestors(labels, parent.id), parent];
  return line.slice(0, maxTagLevels - 1);
}

function toPlace(others: Label[], moved: Label, afterId: string | null): number {
  const siblingIds = others
    .filter(label => label.kind === moved.kind && label.parentId === moved.parentId)
    .map(label => label.id);
  const [firstId] = siblingIds;

  if (afterId === null && firstId !== undefined) {
    return others.findIndex(label => label.id === firstId);
  }

  const isAboveKnown = afterId !== null && siblingIds.includes(afterId);
  return isAboveKnown ? others.findIndex(label => label.id === afterId) + 1 : others.length;
}

function refuse(refusal: LabelRefusal): LabelChangeResult {
  return { type: 'refused', refusal };
}
