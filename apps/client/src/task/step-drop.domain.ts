import type { SharedValue } from 'react-native-reanimated';

export interface DropGroup {
  groupKey: string | null;
  level: number;
  isAllowed: boolean;
}

export interface DropRow {
  key: string;
  height: number;
  space: number;
  passDistance: number;
  outside: DropGroup;
  inside: (DropGroup & { isOpen: boolean }) | null;
}

export interface RowDrag {
  key: string;
  startIndex: number;
  others: DropRow[];
  hiddenKeys: string[];
}

export interface DropSpot {
  index: number;
  top: number;
  group: DropGroup;
  isLast: boolean;
}

export type DropStart = Pick<DropSpot, 'index' | 'top'>;

export interface DraggedRow {
  key: string;
  target: DropGroup | null;
}

export interface RowDragValues {
  drag: SharedValue<RowDrag | null>;
  spot: SharedValue<DropSpot | null>;
  heldTop: SharedValue<number | null>;
  offset: SharedValue<number>;
  pageTarget: SharedValue<number>;
  pageStart: SharedValue<number | null>;
}

export interface StepSortStrategySetup {
  values: RowDragValues;
  pageOffset: SharedValue<number> | undefined;
  onSpotChange: (spot: DropSpot) => void;
}

export interface PageSlide {
  target: number;
  slide: number;
}

export interface DraggableRowMotion extends Pick<RowDragValues, 'offset'> {
  slide: SharedValue<number>;
}
