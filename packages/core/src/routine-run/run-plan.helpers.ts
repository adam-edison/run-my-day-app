import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import { toLoopsLeft } from '../task/step-loops.helpers';
import type { Step, Task } from '../task/task.domain';
import type { PlayedTask, RunRoutine, RunStep, StepSave } from './routine-run.domain';
import { isTaskPlaying, readRoundCount, toCompletedTask, toOpenRunSteps } from './run-task.helpers';

export function toRunSteps(routine: Routine, history: DayAndTimeHistory, now: string): RunStep[] {
  return toPlayedTasks(routine, history, now).flatMap(toOpenRunSteps);
}

export function toLooplessStepSaves(
  routine: Routine,
  history: DayAndTimeHistory,
  now: string
): StepSave[] {
  return toPlayedTasks(routine, history, now).flatMap(({ task }) => {
    const openSteps = task.steps.filter(step => step.status !== 'done');
    const loopless = openSteps.filter(step => !hasLoopsLeft(task, step));
    const isNothingLeft = loopless.length === openSteps.length;
    return loopless.map((step, index) => ({
      request: {
        id: task.id,
        stepId: step.id,
        timeSpentSeconds: null,
        run: {
          completionCount: task.completionCount,
          roundCount: readRoundCount(task, step),
          loopCount: step.loopCount,
          isLastOfStep: true,
          isLastOfTask: isNothingLeft && index === loopless.length - 1,
        },
      },
      stepTitle: step.title,
    }));
  });
}

export function toRoutineWithoutTasks(routine: Routine, taskIds: string[]): Routine {
  const entries = routine.entries.flatMap((entry): Routine['entries'] => {
    if ('routine' in entry) {
      return [{ ...entry, routine: toRoutineWithoutTasks(entry.routine, taskIds) }];
    }

    return taskIds.includes(entry.task.id) ? [] : [entry];
  });
  return { ...routine, entries };
}

function toPlayedTasks(routine: Routine, history: DayAndTimeHistory, now: string): PlayedTask[] {
  const tasksAfterRun = new Map<string, Task>();
  return toEntryTasks(routine, []).flatMap((entry, index) => {
    const task = tasksAfterRun.get(entry.task.id) ?? entry.task;

    if (!isTaskPlaying(task, history, now)) {
      return [];
    }

    const completed = toCompletedTask(task, history, now);
    tasksAfterRun.set(task.id, completed);
    return [{ ...entry, task, entryKey: `${index}:${task.id}` }];
  });
}

function toEntryTasks(
  routine: Routine,
  routines: RunRoutine[]
): Pick<PlayedTask, 'task' | 'routines'>[] {
  return routine.entries.flatMap((entry, index) => {
    if ('task' in entry) {
      return [{ task: entry.task, routines }];
    }

    const inner = { key: `${index}:${entry.routine.id}`, name: entry.routine.name };
    return entry.routine.isArchived ? [] : toEntryTasks(entry.routine, [...routines, inner]);
  });
}

function hasLoopsLeft(task: Task, step: Step): boolean {
  const roundCount = readRoundCount(task, step);
  return toLoopsLeft(step, roundCount) > 0;
}
