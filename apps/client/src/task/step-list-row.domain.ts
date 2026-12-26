import type {
  StepListGroupEndRow,
  StepListGroupRow,
  StepListRow,
  StepListStepRow,
  StepPlace,
} from '@run-my-day/core/task-editor';
import type { ComponentType, ReactNode } from 'react';

import type { IconProps } from '../form/form.domain';
import type { StepListProps } from './step.domain';

type StepRowMode = 'editing' | 'selecting' | 'inserting' | 'readOnly';

export interface StepRowColumns {
  loopsWidth: number;
  hasWaitMark: boolean;
}

export interface StepRowsContext extends Pick<StepListProps, 'groups' | 'steps' | 'stepActions'> {
  mode: StepRowMode;
  canMarkDone: boolean;
  columns: StepRowColumns;
  selectedKeys: string[];
  openGroupKeys: string[];
  openKey: string | null;
  newKey: string | null;
  onOpenRow: (key: string) => void;
  onToggleRow: (key: string) => void;
  onOpenEstimate: (key: string) => void;
  onOpenLoops: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleGroupOpen: (key: string) => void;
  onInsertStep: (place: StepPlace) => void;
}

export interface StepRowsProps {
  list: StepRowsContext;
}

export interface StepListRowViewProps {
  row: StepListRow;
  list: StepRowsContext;
  isDragging?: boolean;
}

export interface StepRowProps {
  row: StepListStepRow;
  list: StepRowsContext;
}

export interface StepGroupRowProps {
  row: StepListGroupRow;
  list: StepRowsContext;
}

export interface StepGroupEndProps {
  row: StepListGroupEndRow;
  height: number;
}

export interface StepRowFrameProps {
  row: StepListStepRow | StepListGroupRow;
  list: StepRowsContext;
  name: string;
  isDone: boolean;
  isInGroup: boolean;
  actions: ReactNode;
  children: ReactNode;
}

export interface StepRowLeadProps extends Pick<StepRowFrameProps, 'list' | 'name' | 'isDone'> {
  rowKey: string;
}

export interface StepRowPressAreaProps extends StepRowLeadProps {
  isOpen: boolean;
}

export interface StepRowMarksProps {
  columns: StepRowColumns;
  loopsText: string;
  isWaiting: boolean;
}

export interface StepRowButtonProps {
  label: string;
  text: string;
  icon: ComponentType<IconProps>;
  isPressed?: boolean;
  onPress: () => void;
}

export interface StepLoopsButtonProps {
  name: string;
  loopCount: number;
  onPress: () => void;
}

export interface RowTitleFieldProps {
  label: string;
  placeholder: string;
  value: string;
  canEdit: boolean;
  isStrong?: boolean;
  isFocusedAtStart?: boolean;
  onFocus: () => void;
  onChange: (value: string) => void;
}

export interface DragEnd {
  key: string;
  indexToKey: string[];
}

export interface MoveHandlers {
  onMoveUp: (() => void) | null;
  onMoveDown: (() => void) | null;
}

export const stepRowHeight = 42;

export const rowTitleHeight = 34;

export const guideWidth = 2;

export const emptyGroupHeight = 36;

export const groupEndHeights = { idle: 1, dragging: 16, inserting: 32 };

const loopsIconWidth = 15;

const loopsDigitWidth = 7;

export function toRowColumns(rows: { loopsText: string; isWaiting: boolean }[]): StepRowColumns {
  const longestLength = Math.max(0, ...rows.map(row => row.loopsText.length));
  const textWidth = loopsIconWidth + longestLength * loopsDigitWidth;
  return {
    loopsWidth: longestLength === 0 ? 0 : Math.max(36, textWidth),
    hasWaitMark: rows.some(row => row.isWaiting),
  };
}
