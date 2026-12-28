import {
  type DragShift,
  type HeldLabel,
  type LabelDrag,
  type LabelSpot,
  levelWidth,
  type MovedSpot,
  type SpotRow,
} from './label-spot.domain';

const holdingShare = 0.7;

const plainShare = 0.5;

const intoShare = 0.3;

export function toLabelSpot(held: HeldLabel, others: SpotRow[]): LabelSpot {
  'worklet';
  const { center, height, deepestLevel } = held;
  const heldIndex = toHeldIndex(held, others);
  const intoIndex = toIntoIndex(center / height, heldIndex);
  const into = others[intoIndex];

  if (into !== undefined && into.level < deepestLevel) {
    const level = into.level + 1;
    return { heldIndex, index: intoIndex + 1, level, intoId: into.id, isTooDeep: false };
  }

  const levels = Math.round(held.shift / levelWidth);
  const wantedLevel = held.level + levels;
  return toSpotBetween({ ...held, index: heldIndex }, others, wantedLevel);
}

export function toMovedSpot(
  dragged: LabelDrag,
  previous: LabelSpot | null,
  { down, right }: DragShift
): MovedSpot {
  'worklet';
  const { startIndex, height, others } = dragged;
  const center = (startIndex + 0.5) * height + down;
  const index = previous?.heldIndex ?? startIndex;
  const spot = toLabelSpot({ ...dragged, index, center, shift: right }, others);
  return { spot, settleDistance: (spot.index + 0.5) * height - center };
}

export function toSpotBetween(
  { index, level, deepestLevel }: Pick<HeldLabel, 'index' | 'level' | 'deepestLevel'>,
  others: SpotRow[],
  wantedLevel: number
): LabelSpot {
  'worklet';
  const above = others[index - 1];
  const lowest = others[index]?.level ?? 1;
  const levelInAbove = above === undefined ? 1 : above.level + (above.isClosed ? 0 : 1);
  const highest = Math.min(deepestLevel, levelInAbove);
  const isTooDeep = lowest > highest;
  const fittingLevel = Math.min(highest, wantedLevel);
  const spotLevel = isTooDeep ? level : Math.max(lowest, fittingLevel);
  return { heldIndex: index, index, level: spotLevel, intoId: null, isTooDeep };
}

export function toPlacedKeys(keys: string[], key: string, belowId: string | undefined): string[] {
  'worklet';
  const otherKeys = keys.filter(otherKey => otherKey !== key);
  const place = belowId === undefined ? otherKeys.length : otherKeys.indexOf(belowId);
  const above = otherKeys.slice(0, place);
  const below = otherKeys.slice(place);
  return [...above, key, ...below];
}

function toHeldIndex(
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

function toIntoIndex(centerInRows: number, heldIndex: number): number {
  'worklet';

  if (centerInRows > heldIndex + 1 + intoShare) {
    return heldIndex;
  }

  return centerInRows < heldIndex - intoShare ? heldIndex - 1 : -1;
}
