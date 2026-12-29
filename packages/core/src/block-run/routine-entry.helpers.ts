import type { Routine } from '../routine/routine.domain';
import type { RunStep } from '../routine-run/routine-run.domain';
import { toRoutineWithoutTasks, toRunPlan } from '../routine-run/run-plan.helpers';
import type { Task } from '../task/task.domain';
import type { BlockLists, BlockProgress, PlannedRoutine } from './block-plan.domain';

export function toRoutineEntrySteps(
  { routine }: PlannedRoutine,
  { playCount, outTaskIds }: Pick<BlockProgress, 'playCount' | 'outTaskIds'>,
  { tasks, history, now }: Pick<BlockLists, 'tasks' | 'history' | 'now'>
): RunStep[] {
  if (routine.isArchived) {
    return [];
  }

  const taskEntries = tasks.map(task => [task.id, task] as const);
  const tasksById = new Map(taskEntries);
  const current = toCurrentRoutine(routine, tasksById);
  const playing = toRoutineWithoutTasks(current, outTaskIds);
  const { id: routineId, name } = routine;
  const outer = { key: `${playCount}:${routineId}`, name, routineId, isInBlock: true };
  const { steps } = toRunPlan({ type: 'routine', routine: playing }, history, now);
  return steps.map(step => ({
    ...step,
    entryKey: `${playCount}:${step.entryKey}`,
    routines: [outer, ...step.routines],
  }));
}

function toCurrentRoutine(routine: Routine, tasksById: ReadonlyMap<string, Task>): Routine {
  const entries = routine.entries.flatMap((entry): Routine['entries'] => {
    if ('routine' in entry) {
      return [{ ...entry, routine: toCurrentRoutine(entry.routine, tasksById) }];
    }

    const task = tasksById.get(entry.task.id);
    return task === undefined ? [] : [{ ...entry, task }];
  });
  return { ...routine, entries };
}
