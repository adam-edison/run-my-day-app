import type { Task } from '../task/task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { StepRunRecord } from './run-record.domain';
import type { RunStep, RunView } from './saved-run.domain';

export interface StartedInView {
  started: RunStep[];
  running: RunStep | undefined;
  stepRuns: StepRunRecord[];
}

export interface PlannedSoFar {
  fixed: RunStep[];
  running: RunStep | undefined;
  earlier: RunStep[];
}

export interface ViewTasks extends RunView {
  tasks: Task[];
}

export interface RunViewApiInterface {
  listViewTasks(views: RunView[], signal: AbortSignal): Promise<ViewTasks[]>;
}

export type PlacedRun = Pick<
  RoutineRunContext,
  | 'places'
  | 'steps'
  | 'currentIndex'
  | 'saves'
  | 'stepRuns'
  | 'skippedIndexes'
  | 'awayTaskIds'
  | 'stoppedTaskIds'
  | 'busyTaskIds'
>;
