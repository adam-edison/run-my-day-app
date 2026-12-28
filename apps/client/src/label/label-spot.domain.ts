import type { SharedValue } from 'react-native-reanimated';

export interface SpotRow {
  id: string;
  level: number;
  isClosed: boolean;
}

export interface HeldLabel {
  index: number;
  center: number;
  shift: number;
  height: number;
  level: number;
  deepestLevel: number;
}

export interface LabelSpot {
  heldIndex: number;
  index: number;
  level: number;
  intoId: string | null;
  isTooDeep: boolean;
}

export interface LabelDrag extends Pick<HeldLabel, 'height' | 'level' | 'deepestLevel'> {
  id: string;
  startIndex: number;
  others: SpotRow[];
  hiddenIds: string[];
}

export interface DragShift {
  down: number;
  right: number;
}

export interface MovedSpot {
  spot: LabelSpot;
  settleDistance: number;
}

export interface DragStart {
  id: string;
  x: number;
  y: number;
}

export interface LabelSortValues {
  drag: SharedValue<LabelDrag | null>;
  start: SharedValue<DragStart | null>;
  spot: SharedValue<LabelSpot | null>;
  settleDistance: SharedValue<number>;
}

export interface LabelSettle {
  id: SharedValue<string | null>;
  share: SharedValue<number>;
  distance: SharedValue<number>;
}

export const levelWidth = 18;

export const hiddenRowHeight = 1;
