import type { DraggedRow, DropSpot, OtherRow } from './step-drop.domain';

const groupShare = 0.75;

const extraSwapDistance = 5;

export function toLowerSpot(
  { index: start, top: startTop, height, center }: DraggedRow,
  others: OtherRow[]
): DropSpot {
  'worklet';
  let index = start;
  let top = startTop;

  for (const row of others.slice(start)) {
    const rowTop = top + height;
    const swapDistance = (row.height - height) / 2 + Math.min(extraSwapDistance, row.height / 2);
    const bound = rowTop + (row.groupKey === null ? swapDistance : row.height * groupShare);

    if (center <= bound) {
      return { index, groupKey: center > rowTop ? row.groupKey : null };
    }

    top += row.height;
    index += 1;
  }

  return { index, groupKey: null };
}

export function toUpperSpot(
  { index: start, top: startTop, height, center }: DraggedRow,
  others: OtherRow[]
): DropSpot {
  'worklet';
  let index = start;
  let bottom = startTop;

  for (const row of others.slice(0, start).reverse()) {
    const swapDistance = (row.height - height) / 2 + Math.min(extraSwapDistance, row.height / 2);
    const bound = bottom - (row.groupKey === null ? swapDistance : row.height * groupShare);

    if (center >= bound) {
      return { index, groupKey: center < bottom ? row.groupKey : null };
    }

    bottom -= row.height;
    index -= 1;
  }

  return { index, groupKey: null };
}
