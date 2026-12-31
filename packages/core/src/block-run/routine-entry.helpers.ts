import type { Routine, SentRoutine } from '../routine/routine.domain';
import { toRoutineWithoutTasks, toRunPlan } from '../routine-run/run-plan.helpers';
import type { RunPlan } from '../routine-run/run-plan.domain';
import type { RunRoutine, RunStep } from '../routine-run/run-step.domain';
import type { Task } from '../task/task.domain';
import type {
  BlockProgress,
  PlannedEntry,
  PlannedRoutine,
  RoutineLists,
} from './block-plan.domain';

export function toRoutineEntrySteps(
  entry: PlannedRoutine,
  progress: Pick<BlockProgress, 'playCount' | 'passCount' | 'outTaskIds'>,
  lists: RoutineLists
): RunStep[] {
  const { playCount, outTaskIds } = progress;
  const outer = toEntryRoutines(entry, progress);
  const { steps } = toRoutineEntryPlan(entry, outTaskIds, lists);
  return steps.map(step => ({
    ...step,
    entryKey: `${playCount}:${step.entryKey}`,
    routines: [...outer, ...step.routines],
  }));
}

export function toEntryRoutines(
  { routines }: PlannedEntry,
  { passCount }: Pick<BlockProgress, 'passCount'>
): RunRoutine[] {
  return routines.map(routine => ({ ...routine, key: `${passCount}:${routine.key}` }));
}

export function toRoutineEntryPlan(
  { routine }: PlannedRoutine,
  outTaskIds: string[],
  { tasks, history, now }: RoutineLists
): RunPlan {
  if (routine.isArchived) {
    return { steps: [], saves: [] };
  }

  const taskEntries = tasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  const current = toCurrentRoutine(routine, tasksById);
  const playing = toRoutineWithoutTasks(current, outTaskIds);
  return toRunPlan({ type: 'routine', routine: playing }, history, now);
}

function toCurrentRoutine(routine: SentRoutine, tasksById: ReadonlyMap<string, Task>): Routine {
  const entries = routine.entries.flatMap((entry): Routine['entries'] => {
    if ('routine' in entry) {
      return [{ ...entry, routine: toCurrentRoutine(entry.routine, tasksById) }];
    }

    if ('view' in entry) {
      return [];
    }

    const task = tasksById.get(entry.task.id);
    return task === undefined ? [] : [{ ...entry, task }];
  });
  return { ...routine, entries };
}
