import type { Task } from '../task/task.domain';
import type { RoutineRunContext, RunRoutine } from './routine-run.domain';

export interface PlayedTask {
  entryKey: string;
  routines: RunRoutine[];
  task: Task;
}

export type RunPlan = Pick<RoutineRunContext, 'steps' | 'saves'>;
