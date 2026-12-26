import type { SharedValue } from 'react-native-reanimated';

export interface DraggedRow {
  index: number;
  top: number;
  height: number;
  center: number;
}

export interface OtherRow {
  height: number;
  groupKey: string | null;
}

export interface DropSpot {
  index: number;
  groupKey: string | null;
}

export interface StepSortValues {
  groupKeyByRow: SharedValue<Record<string, string>>;
  dropGroupKey: SharedValue<string | null>;
}
