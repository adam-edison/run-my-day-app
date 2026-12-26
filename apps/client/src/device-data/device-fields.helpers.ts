import type { SavedRoutine } from '@run-my-day/core/routine';
import { optionalDueSchema, optionalRepeatSchema, type Task } from '@run-my-day/core/task';

export function readTaskFields(task: Task): Task {
  const steps = task.steps.map(step => ({
    ...step,
    groupId: step.groupId ?? null,
    finishedRounds: step.finishedRounds ?? 0,
    finishedLoops: step.finishedLoops ?? 0,
  }));
  const groups = (task.groups ?? []).map(group => ({ ...group, position: group.position ?? 0 }));
  return {
    ...task,
    completionCount: task.completionCount ?? 0,
    groups,
    steps,
    due: optionalDueSchema.parse(task.due),
    repeat: optionalRepeatSchema.parse(task.repeat),
  };
}

export function readRoutineFields(routine: SavedRoutine): SavedRoutine {
  return { ...routine, lastRunAt: routine.lastRunAt ?? null };
}
