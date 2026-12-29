import type { MatchingView } from '../routine/routine-views.domain';
import type { Task } from '../task/task.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { RoutineRunContext, RunRoutine, RunStep, StepSave } from './routine-run.domain';
import type { StepRunRecord } from './run-record.domain';

export type RunView = MatchingView & Pick<TaskView, 'limit'>;

export interface PlannedTask {
  entryKey: string;
  taskId: string;
  steps: RunStep[];
  saves: StepSave[];
}

export interface RunPlace {
  place: number;
  routines: RunRoutine[];
  view: RunView | null;
  tasks: PlannedTask[];
}

export interface StartedInView {
  started: RunStep[];
  stepRuns: StepRunRecord[];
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
  | 'saves'
  | 'stepRuns'
  | 'skippedIndexes'
  | 'awayTaskIds'
  | 'stoppedTaskIds'
  | 'busyTaskIds'
>;
