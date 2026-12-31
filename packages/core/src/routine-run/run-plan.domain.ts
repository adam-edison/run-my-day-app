import type { Task } from '../task/task.domain';
import type { RoutineRunContext } from './routine-run.domain';
import type { DoneStepSave } from './run-save.domain';
import type { RunRoutine } from './run-step.domain';

export interface PlayedTask {
  entryKey: string;
  routines: RunRoutine[];
  task: Task;
}

export interface RunPlan extends Pick<RoutineRunContext, 'steps'> {
  saves: DoneStepSave[];
}
