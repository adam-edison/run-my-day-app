import type { Task } from '../task/task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { RunRoutine } from './saved-run.domain';

export interface PlayedTask {
  entryKey: string;
  routines: RunRoutine[];
  task: Task;
}

export type RunPlan = Pick<RoutineRunContext, 'steps' | 'saves'>;
