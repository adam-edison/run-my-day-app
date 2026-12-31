import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine, RoutineAnnouncements } from '../routine/routine.domain';
import { toDueHere } from '../task/due-zone.helpers';
import type { RoundCounts } from '../task/step-loops.domain';
import { hasProgress, toLoopsLeft, toRoundCounts } from '../task/step-loops.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Step, Task, TaskStatus } from '../task/task.domain';
import { toOpenRunSteps } from './run-plan-steps.helpers';
import type { PlayedTask, RunPlan } from './run-plan.domain';
import type { RunContent } from './run-source.domain';
import type { RunRoutine, RunStep, StepSave } from './saved-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunName(content: RunContent): string {
  if (content.type === 'routine') {
    return content.routine.name;
  }

  return content.type === 'task' ? content.task.title : content.step.title;
}

export function toRunAnnouncements(content: RunContent): RoutineAnnouncements {
  if (content.type !== 'routine') {
    return { announcesStart: false, announcesEnd: false };
  }

  const { announcesStart, announcesEnd } = content.routine;
  return { announcesStart, announcesEnd };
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

function toTaskRunSteps(played: PlayedTask): RunStep[] {
  const [first, ...later] = toOpenRunSteps(played);
  const isResumed = played.task.steps.some(hasProgress);
  return first === undefined ? [] : [{ ...first, isResumed }, ...later];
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
}: ReturnType<typeof toLooplessStepSaves>[number]): StepSave {
  return { request: { ...request, run: { ...request.run, isLastOfTask: false } }, stepTitle };
}

function toStartedTasks(task: Task): PlayedTask[] {
  return isLockedStatus(task.status) ? [] : [{ task, entryKey: `0:${task.id}`, routines: [] }];
}

function toLooplessStepSaves({ task }: PlayedTask) {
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

    const { id: routineId, name, isArchived, announcesStart, announcesEnd } = entry.routine;
    const key = `${index}:${routineId}`;
    const inner = { key, name, routineId, announcesStart, announcesEnd };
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

function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  if (!runnableStatuses.has(task.status)) {
    return false;
  }

  if (task.due === null) {
    return true;
  }

  const today = toUserDate(history, now);
  const { date } = toDueHere(task.due, { history, now });
  return Temporal.PlainDate.compare(date, today) <= 0;
}
