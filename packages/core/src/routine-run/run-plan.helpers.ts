import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Routine, RoutineSettings } from '../routine/routine.domain';
import type { RoundCounts } from '../task/step-loops.domain';
import { toLoopsLeft, toRoundCounts } from '../task/step-loops.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Step, Task } from '../task/task.domain';
import { toOpenRunSteps, toTaskRunSteps } from './run-plan-steps.helpers';
import type { PlayedTask, RunPlan } from './run-plan.domain';
import type { DoneStepSave } from './run-save.domain';
import type { RunContent } from './run-source.domain';
import type { RunRoutine, RunStep } from './run-step.domain';
import { isTaskPlaying, toCompletedTask } from './run-task.helpers';

export function toRunName(content: RunContent): string {
  if (content.type === 'routine') {
    return content.routine.name;
  }

  return content.type === 'task' ? content.task.title : content.step.title;
}

export function toRunSettings(content: RunContent): RoutineSettings {
  if (content.type !== 'routine') {
    return { announcesStart: false, announcesEnd: false };
  }

  const { announcesStart, announcesEnd, music } = content.routine;
  return { announcesStart, announcesEnd, music };
}

export function toRunPlan(content: RunContent, history: DayAndTimeHistory, now: string): RunPlan {
  if (content.type === 'step') {
    return toOneStepPlan(content.task, content.step.id);
  }

  const playedTasks =
    content.type === 'routine'
      ? toPlayedTasks(content.routine, history, now)
      : toStartedTasks(content.task);
  return {
    steps: playedTasks.flatMap(toTaskRunSteps),
    saves: playedTasks.flatMap(toLooplessStepSaves),
  };
}

export function toPlanWithoutTasks({ steps, saves }: RunPlan, taskIds: string[]): RunPlan {
  return {
    steps: steps.filter(({ taskId }) => !taskIds.includes(taskId)),
    saves: saves.filter(({ request }) => !taskIds.includes(request.id)),
  };
}

export function toRoutineWithoutTasks(routine: Routine, taskIds: string[]): Routine {
  const entries = routine.entries.flatMap((entry): Routine['entries'] => {
    if ('routine' in entry) {
      return [{ ...entry, routine: toRoutineWithoutTasks(entry.routine, taskIds) }];
    }

    return 'task' in entry && taskIds.includes(entry.task.id) ? [] : [entry];
  });
  return { ...routine, entries };
}

export function toLooplessStepSaves({ task }: Pick<PlayedTask, 'task'>) {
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
        ...toRunRoundCounts(task, step),
        loopCount: step.loopCount,
        isLastOfStep: true,
        isLastOfTask: isNothingLeft && index === loopless.length - 1,
      },
    },
    stepTitle: step.title,
  }));
}

function toOneStepPlan(task: Task, stepId: string): RunPlan {
  const started = toStartedTasks(task);
  const steps = started.flatMap(toOpenRunSteps).filter(step => step.stepId === stepId);
  const saves = started.flatMap(toLooplessStepSaves);
  return {
    steps: steps.filter(step => isSameRound(step, steps[0])),
    saves: saves.filter(({ request }) => request.stepId === stepId).map(toSaveOfOneStep),
  };
}

function toSaveOfOneStep({
  request,
  stepTitle,
}: ReturnType<typeof toLooplessStepSaves>[number]): DoneStepSave {
  return { request: { ...request, run: { ...request.run, isLastOfTask: false } }, stepTitle };
}

function toStartedTasks(task: Task): PlayedTask[] {
  return isLockedStatus(task.status) ? [] : [{ task, entryKey: `0:${task.id}`, routines: [] }];
}

function toRunRoundCounts(task: Task, step: Step): RoundCounts {
  const { roundCount, outerRoundCount } = toRoundCounts(step.groupId, task.groups);
  return outerRoundCount === undefined ? { roundCount } : { roundCount, outerRoundCount };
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

    if ('view' in entry) {
      return [];
    }

    const { id: routineId, name, isArchived } = entry.routine;
    const { announcesStart, announcesEnd, music } = entry.routine;
    const key = `${index}:${routineId}`;
    const inner = { key, name, routineId, announcesStart, announcesEnd, music };
    return isArchived ? [] : toEntryTasks(entry.routine, [...routines, inner]);
  });
}

function isSameRound({ groups }: RunStep, first: RunStep | undefined): boolean {
  return groups.every((group, level) => group.roundNumber === first?.groups[level]?.roundNumber);
}

function hasLoopsLeft(task: Task, step: Step): boolean {
  const counts = toRoundCounts(step.groupId, task.groups);
  return toLoopsLeft(step, counts) > 0;
}
