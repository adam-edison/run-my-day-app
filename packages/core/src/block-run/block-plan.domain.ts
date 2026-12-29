import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import type { Routine } from '../routine/routine.domain';
import type { RunStep } from '../routine-run/routine-run.domain';
import type { OrderedTaskViewQuery } from '../task-view/task-view.domain';
import type { Task } from '../task/task.domain';

export interface PlannedRoutine {
  id: string;
  routine: Routine;
}

export interface ViewLimit {
  unit: 'tasks' | 'steps' | 'minutes';
  count: number;
}

export interface PlannedView {
  id: string;
  viewKey: string;
  query: OrderedTaskViewQuery;
  limit: ViewLimit | null;
}

export type PlannedEntry = PlannedRoutine | PlannedView;

export interface BlockPlan {
  isRepeating: boolean;
  entries: PlannedEntry[];
}

export interface BlockLists {
  tasks: Task[];
  routineTaskIds: ReadonlySet<string>;
  labels: Label[];
  history: DayAndTimeHistory;
  now: string;
}

export interface BlockMoment extends BlockLists {
  viewTasks: ReadonlyMap<string, Task[]>;
}

export interface EntryRun {
  steps: RunStep[];
  taskIds: string[];
  stepCount: number;
  playedSeconds: number;
}

export interface SkippedLoop {
  taskId: string;
  stepId: string;
}

export interface StoppedTask {
  viewKey: string;
  taskId: string;
  entryKey: string;
}

export interface BlockProgress {
  position: number;
  hasPassPlayed: boolean;
  playCount: number;
  entryRun: EntryRun | null;
  completedTaskIds: string[];
  outTaskIds: string[];
  skippedLoops: SkippedLoop[];
  stoppedTasks: StoppedTask[];
}

export interface BlockPlay {
  plan: BlockPlan;
  progress: BlockProgress;
}

export type NextStep =
  | { type: 'step'; step: RunStep; progress: BlockProgress }
  | { type: 'over'; progress: BlockProgress };

export interface PlayedStep {
  outcome: 'done' | 'skipped';
  playedSeconds: number;
}

export interface RunStops {
  blockEndsAt: number | null;
  bufferMinutes: number;
  nextBlockStartsAt: number | null;
}

export interface BlockLength {
  startsAt: number;
  endsAt: number;
  bufferMinutes: number;
}
