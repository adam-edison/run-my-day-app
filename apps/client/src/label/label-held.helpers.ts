import type { HeldLabel, SpotRow } from './label-spot.domain';

const holdingShare = 0.7;

const plainShare = 0.5;

const intoShare = 0.3;

export function toIntoIndex(centerInRows: number, heldIndex: number): number {
  'worklet';

  if (centerInRows > heldIndex + 1 + intoShare) {
    return heldIndex;
  }

  return centerInRows < heldIndex - intoShare ? heldIndex - 1 : -1;
}

export function toHeldIndex(
  { index: start, center, height, deepestLevel }: HeldLabel,
  others: SpotRow[]
): number {
  'worklet';
  let index = start;

  for (const row of others.slice(start)) {
    const share = row.level < deepestLevel ? holdingShare : plainShare;

    if (center <= (index + 1 + share) * height) {
      break;
    }

    index += 1;
  }

  for (const row of others.slice(0, index).reverse()) {
    const share = row.level < deepestLevel ? holdingShare : plainShare;

    if (center >= (index - share) * height) {
      break;
    }

    index -= 1;
  }

  return index;
}
