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

export interface OneBlockSection {
  key: string;
  title: string;
  isToday: boolean;
  time: string | null;
  noteText: string | null;
  overMinutes: number;
  rows: OneBlockRow[];
}

export interface OneBlockCalendar {
  weekdays: string[];
  cells: PlanCell[];
}

export interface OneBlockContent {
  calendar: OneBlockCalendar | null;
  sections: OneBlockSection[];
}

export interface OneBlockPage extends OneBlockContent {
  title: string;
  move: number;
  canMoveBack: boolean;
  canMoveForward: boolean;
  readUntilText: string | null;
}
