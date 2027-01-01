import type { PlanCell, PlanRange } from '../task-view-plan/task-view-plan.domain';
import type { PlannedEvent, PlanViewRow, PlanViewSource } from './plan-view.domain';

export type OneBlockSpan = 'week' | 'month';

export interface OneBlockPlace {
  span: OneBlockSpan;
  move: number;
  chosenDay: string | null;
}

export interface OneBlockRange extends PlanRange {
  move: number;
  lastOpenDay: string;
  isLast: boolean;
}

export interface OneBlockSource extends Pick<PlanViewSource, 'input' | 'timeline'> {
  blockId: string;
  starts: PlannedEvent[];
}

export interface OneBlockRow extends PlanViewRow {
  doesFit: boolean;
}

export interface OneBlockStart {
  key: string;
  time: string;
  workText: string;
  overMinutes: number;
  rows: OneBlockRow[];
}

export interface OneBlockDay {
  date: string;
  name: string;
  dayOfMonth: number;
  isToday: boolean;
  emptyText: string;
  starts: OneBlockStart[];
}

export interface ChosenOneBlockDay extends OneBlockDay {
  title: string;
}

export type OneBlockContent =
  | { span: 'week'; days: OneBlockDay[] }
  | { span: 'month'; weekdays: string[]; cells: PlanCell[]; chosen: ChosenOneBlockDay };

export interface OneBlockPage {
  title: string;
  move: number;
  canMoveBack: boolean;
  canMoveForward: boolean;
  content: OneBlockContent;
  readUntilText: string | null;
}
