import type {
  PlanCell,
  PlanClock,
  PlanDay,
  PlanPlace,
  PlanRow,
  PlanSpan,
  TaskViewPlanRead,
  TaskViewPlanState,
} from '@run-my-day/core/task-view-plan';
import type { PropsWithChildren } from 'react';

export interface TaskViewPlanScreenProps {
  viewId: string;
}

export interface TaskViewPlanMessageProps {
  phase: Exclude<TaskViewPlanState['phase'], 'ready'>;
  onRetry: () => void;
}

export interface PlanActions {
  onChooseSpan: (span: PlanSpan) => void;
  onMove: (by: number) => void;
  onChooseCell: (id: string) => void;
}

export interface LoadedPlanProps extends PlanActions {
  read: TaskViewPlanRead;
  place: PlanPlace;
  moment: PlanClock;
}

export interface PlanArrowsProps {
  span: PlanSpan;
  canMoveBack: boolean;
  canMoveForward: boolean;
  onMove: (by: number) => void;
}

export interface PlanCalendarProps {
  label: string;
  weekdays: string[];
  cells: PlanCell[];
  cellsPerRow: number;
  onChooseCell: (id: string) => void;
}

export interface PlanCellButtonProps {
  cell: PlanCell;
  onPress: () => void;
}

export interface PlanDayItemProps {
  day: PlanDay;
}

export interface PlanDayFrameProps extends PropsWithChildren {
  day: Pick<PlanDay, 'name' | 'dayOfMonth' | 'isToday'>;
  timeText: string | null;
  height: number;
}

export interface PlanTaskItemProps {
  row: PlanRow;
  index: number;
}

export type PlanItem =
  | { type: 'day'; key: string; day: PlanDay }
  | { type: 'heading'; key: string; label: string }
  | { type: 'task'; key: string; row: PlanRow; index: number }
  | { type: 'noTasks'; key: string };
