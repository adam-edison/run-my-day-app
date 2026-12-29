import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';
import type { RoutineView } from '../routine/routine.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunRoutine } from './saved-run.domain';

export interface PlayedTask {
  entryKey: string;
  routines: RunRoutine[];
  task: Task;
}

export interface PlanMoment {
  history: DayAndTimeHistory;
  now: string;
}

export type EntryPlace = { routines: RunRoutine[] } & ({ task: Task } | { view: RoutineView });

export type RunPlan = Pick<RoutineRunContext, 'steps' | 'saves' | 'places'>;
