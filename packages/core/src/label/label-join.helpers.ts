import { toComparedName } from './label-tree.helpers';
import type { Label, LabelsAfterChange } from './label.domain';

export function isSamePlaceAndName(first: Label, second: Label): boolean {
  const isSamePlace = first.kind === second.kind && first.parentId === second.parentId;
  return isSamePlace && toComparedName(first.name) === toComparedName(second.name);
}

export function joinSameNames(labels: Label[]): LabelsAfterChange {
  const [pair] = labels.flatMap((label, index) => {
    const twin = labels.slice(index + 1).find(other => isSamePlaceAndName(label, other));
    return twin === undefined ? [] : [{ first: label, second: twin }];
  });

  if (pair === undefined) {
    return { labels, replacements: [] };
  }

  const isSecondOlder = isOlder(pair.second, pair.first);
  const kept = isSecondOlder ? pair.second : pair.first;
  const joined = isSecondOlder ? pair.first : pair.second;
  const nested = labels.filter(label => label.parentId === joined.id);
  const moved = nested.map(label => ({ ...label, parentId: kept.id }));
  const others = labels.filter(label => label.id !== joined.id && label.parentId !== joined.id);
  const rest = joinSameNames([...others, ...moved]);
  const replacements = [{ id: joined.id, newId: kept.id }, ...rest.replacements];
  return { labels: rest.labels, replacements };
}

function isOlder(first: Label, second: Label): boolean {
  return first.createdAt === second.createdAt
    ? first.id < second.id
    : first.createdAt < second.createdAt;
}
