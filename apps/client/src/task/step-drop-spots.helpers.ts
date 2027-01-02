import type { DropRow, DropSpot, DropStart } from './step-drop.domain';
import { toSpotBetween, toSpotInside } from './step-drop-groups.helpers';
import { stepRowHeight } from './step-list-row.domain';

export function toLowerSpot(others: DropRow[], start: DropStart, center: number): DropSpot {
  'worklet';
  let { index, top } = start;

  for (const row of others.slice(index)) {
    const rowTop = top + stepRowHeight;

    if (center <= rowTop + row.passDistance) {
      break;
    }

    if (row.inside !== null && center <= rowTop + stepRowHeight) {
      return toSpotInside(row.inside, { index, top });
    }

    top += row.height;
    index += 1;
  }

  return toSpotBetween(others, { index, top });
}

export function toUpperSpot(others: DropRow[], start: DropStart, center: number): DropSpot {
  'worklet';
  let { index, top } = start;

  for (const row of others.slice(0, index).reverse()) {
    const rowTop = top - row.height;
    const passDistance = row.inside === null ? row.passDistance : stepRowHeight;

    if (center >= rowTop + passDistance) {
      break;
    }

    index -= 1;
    top = rowTop;

    if (row.inside !== null && center >= rowTop) {
      return toSpotInside(row.inside, { index, top });
    }
  }

  return toSpotBetween(others, { index, top });
}
