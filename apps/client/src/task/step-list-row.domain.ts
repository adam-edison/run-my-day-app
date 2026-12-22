import type { StepListGroupRow, StepListRow, StepListStepRow } from '@run-my-day/core/task-editor';
import type { ReactNode } from 'react';

import { spacing } from '../theme/theme.domain';

import type { StepListProps, StepRowProps } from './step.domain';

type StepRowHandlers = Pick<
  StepRowProps,
  'onRenameStep' | 'onOpenEstimate' | 'onOpenLoopCount' | 'onOpenSettings' | 'onOpenTimeSpent'
>;

export interface StepRowsContext extends Pick<StepListProps, 'groups' | 'steps' | 'stepActions'> {
  canEditSteps: boolean;
  canMarkDone: boolean;
  isSelecting: boolean;
  isSortable: boolean;
  selectedKeys: string[];
  openGroupKeys: string[];
  rowProps: StepRowHandlers;
  onToggleGroupOpen: (key: string) => void;
  onOpenGroupLoops: (key: string) => void;
}

export interface StepRowsProps {
  list: StepRowsContext;
}

export interface StepListRowViewProps {
  row: StepListRow;
  list: StepRowsContext;
}

export interface StepListItemRowProps {
  row: StepListStepRow;
  list: StepRowsContext;
}

export interface StepGroupRowProps {
  row: StepListGroupRow;
  list: StepRowsContext;
}

type StepGroupFramePart = 'whole' | 'top' | 'middle' | 'bottom';

export interface StepGroupFrameProps {
  part: StepGroupFramePart;
  isSelected: boolean;
  children?: ReactNode;
}

export interface DragEnd {
  key: string;
  indexToKey: string[];
}

export interface MoveHandlers {
  onMoveUp: (() => void) | null;
  onMoveDown: (() => void) | null;
}

export const GROUP_BORDER_WIDTH = 1.5;
export const ROW_GAP = spacing.sm;
export const GROUP_ROW_GAP = spacing.xs;
export const GROUP_RULE_INSET = spacing.md;
export const GROUP_RULE_GAP = spacing.sm;
export const GROUP_RIGHT_INSET = spacing.xs;
export const GROUP_END_ROOM = spacing.xxxl + spacing.sm;
