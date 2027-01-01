import type { Block } from '../block/block.domain';
import type { BlockPlan, BlockProgress } from '../block-run/block-plan.domain';
import type { BlockScreenMoment } from '../block-screen/block-screen.domain';
import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { TimelineEvent, TimelineMoment } from '../day-timeline/day-timeline.domain';
import type { RunStep } from '../routine-run/run-step.domain';
import type { Task } from '../task/task.domain';

export type PlanViewSpan = 'day' | 'week' | 'overbooked';

export interface BlockOnNow {
  eventId: string;
  blockId: string;
  plan: BlockPlan | null;
  progress: BlockProgress;
}

export interface PlanViewMoment extends BlockScreenMoment {
  blocksOnNow: BlockOnNow[];
}

export interface PlannedStep {
  step: RunStep;
  itemSeconds: number;
  plannedSeconds: number;
  isFinished: boolean;
}

export interface PlannedWork {
  steps: PlannedStep[];
  passSteps: RunStep[];
  stepsNotReached: PlannedStep[];
}

export interface PlannedPass {
  steps: PlannedStep[];
  stepsNotReached: PlannedStep[];
  leftSeconds: number;
}

export interface PlannedRowName {
  title: string;
  routineId: string | null;
  taskId: string | null;
}

export interface PlannedRow extends PlannedRowName {
  key: string;
  plannedSeconds: number;
  neededSeconds: number;
}

export interface WorkedTime {
  history: DayAndTimeHistory;
  startsAt: number;
}

export interface EventAhead {
  event: TimelineEvent;
  block: Block;
}

export interface PlannedEvent extends EventAhead {
  lengthSeconds: number;
  plannedSeconds: number;
  workSeconds: number;
  roomSeconds: number;
  overMinutes: number;
  rows: PlannedRow[];
  rowsNotReached: PlannedRow[];
}

export interface EventPlan {
  plannedEvent: PlannedEvent;
  tasksAfter: Task[];
}

export type EventPlanner = (lastDay: string) => PlannedEvent[];

export interface PlanViewSource {
  input: PlanViewMoment;
  timeline: TimelineMoment;
  planUntil: EventPlanner;
}

export interface PlanViewPlace {
  span: PlanViewSpan;
  move: number;
}

export interface ShownPlanDays {
  title: string;
  move: number;
  isLast: boolean;
  days: string[];
}

export interface PlanViewRow extends PlannedRowName {
  key: string;
  timeText: string;
}

export interface PlanViewBlock {
  key: string;
  blockId: string;
  time: string;
  name: string;
  workText: string;
  overMinutes: number;
  isNow: boolean;
  rows: PlanViewRow[];
}

export interface PlanViewDay {
  date: string;
  title: string;
  emptyText: string;
  blocks: PlanViewBlock[];
}

export interface PlanViewPage {
  title: string;
  move: number;
  canMoveBack: boolean;
  canMoveForward: boolean;
  days: PlanViewDay[];
  emptyText: string;
  readUntilText: string | null;
}
