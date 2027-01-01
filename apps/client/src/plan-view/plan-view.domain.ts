import type {
  PlanViewBlock,
  PlanViewMoment,
  PlanViewPage,
  PlanViewRow,
  PlanViewSpan,
} from '@run-my-day/core/plan-view';

export interface PlanViewProps {
  moment: PlanViewMoment;
}

export interface PlanViewMessageProps {
  phase: 'loading' | 'loadFailed' | 'neverRead';
  onRetry: () => void;
}

export interface PlanViewLineProps {
  page: PlanViewPage;
  span: PlanViewSpan;
  onMove: (by: number) => void;
}

export interface PlanViewBlockItemProps {
  block: PlanViewBlock;
  isStriped: boolean;
}

export interface PlanViewTaskItemProps {
  row: PlanViewRow;
  isNow: boolean;
}

export type PlanViewItem =
  | { type: 'day'; key: string; label: string }
  | { type: 'noBlocks'; key: string; text: string }
  | { type: 'block'; key: string; block: PlanViewBlock; isStriped: boolean }
  | { type: 'task'; key: string; row: PlanViewRow; isNow: boolean };
