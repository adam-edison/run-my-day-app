import type {
  StepListGroupEndRow,
  StepListGroupRow,
  StepListRow,
  StepListStepRow,
  StepPlace,
} from '@run-my-day/core/task-editor';
import type { ReactNode } from 'react';

import type { StepListProps } from './step.domain';
import type { DraggedRow, RowDragValues } from './step-drop.domain';

type StepRowMode = 'editing' | 'selecting' | 'inserting' | 'readOnly';

export const groupEndIndents: Record<StepRowMode, number> = {
  editing: 30,
  inserting: 30,
  selecting: 37,
  readOnly: 15,
};

export interface StepRowColumns {
  loopsWidth: number;
  hasWaitMark: boolean;
}

export type StepListDraft = Pick<StepListProps, 'groups' | 'steps'>;

export interface StepRowsContext extends Pick<StepListProps, 'groups' | 'steps' | 'stepActions'> {
  mode: StepRowMode;
  canMarkDone: boolean;
  columns: StepRowColumns;
  selectedKeys: string[];
  openGroupKeys: string[];
  freshKey: string | null;
  dragged: DraggedRow | null;
  onOpenItem: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleGroupOpen: (key: string) => void;
  onInsertAt: (place: StepPlace) => void;
}

export interface StepRowsProps {
  list: StepRowsContext;
}

export interface StepListRowViewProps {
  row: StepListRow;
  list: StepRowsContext;
}

export interface DraggableStepRowProps extends StepListRowViewProps {
  motion: Pick<RowDragValues, 'offset' | 'slide'>;
  isHidden: boolean;
}

export interface LandingLineProps {
  level: number;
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
  mode: StepRowMode;
  height: number;
  isTaken: boolean;
}

export interface StepRowFrameProps {
  row: StepListStepRow | StepListGroupRow;
  list: StepRowsContext;
  name: string;
  isDone: boolean;
  children: ReactNode;
}

export interface StepRowLook {
  isHeld: boolean;
  isTarget: boolean;
  level: number;
  landingLevel: number | null;
}

export interface StepRowLeadProps extends Pick<StepRowFrameProps, 'list' | 'name' | 'isDone'> {
  rowKey: string;
}

export interface StepRowMarksProps {
  columns: StepRowColumns;
  loopsText: string;
  isWaiting: boolean;
}

export interface RowTitleProps {
  label: string;
  placeholder: string;
  value: string;
  isStrong?: boolean;
}

export interface MoveHandlers {
  onMoveUp: (() => void) | null;
  onMoveDown: (() => void) | null;
}

export const stepRowHeight = 42;

export const rowTitleHeight = 34;

export const guideWidth = 2;

export const emptyGroupHeight = 36;

export const groupEndHeights = { idle: 1, dragging: 24, inserting: 32 };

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
