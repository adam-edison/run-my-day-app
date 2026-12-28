import type { LabelDrop, LabelRow, MoveLabelRequest } from './label.domain';

export function toLabelMove(
  otherRows: LabelRow[],
  { id, index, level, intoId }: LabelDrop
): MoveLabelRequest {
  const above = otherRows[index - 1];

  if (intoId !== null) {
    return { id, parentId: intoId, afterId: null };
  }

  if (above === undefined) {
    return { id, parentId: null, afterId: null };
  }

  if (level > above.level) {
    return { id, parentId: above.label.id, afterId: null };
  }

  const closestFirst = otherRows.slice(0, index).reverse();
  const sibling = closestFirst.find(row => row.level <= level) ?? above;
  return { id, parentId: sibling.label.parentId, afterId: sibling.label.id };
}
