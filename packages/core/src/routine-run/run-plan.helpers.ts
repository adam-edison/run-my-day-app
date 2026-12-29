import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Routine } from '../routine/routine.domain';
import { toDueHere } from '../task/due-zone.helpers';
import { toLoopsLeft, toNextLoop, toRoundCount } from '../task/step-loops.helpers';
import { toGroupEstimateSeconds } from '../task/task-estimate.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Step, Task, TaskStatus } from '../task/task.domain';
import type { PlayedTask, RunPlan } from './run-plan.domain';
import type { RunContent } from './run-source.domain';
import type { RunGroup, RunRoutine, RunStep, StepSave } from './saved-run.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function toRunName(content: RunContent): string {
  if (content.type === 'routine') {
    return content.routine.name;
  }

  return content.type === 'task' ? content.task.title : content.step.title;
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
    steps: playedTasks.flatMap(toOpenRunSteps),
    saves: playedTasks.flatMap(toLooplessStepSaves),
  };
}

export function toPlanWithoutTasks({ steps, saves }: RunPlan, taskIds: string[]): RunPlan {
  return {
    steps: steps.filter(({ taskId }) => !taskIds.includes(taskId)),
    saves: saves.filter(({ request }) => !taskIds.includes(request.id)),
  };
}

function toOneStepPlan(task: Task, stepId: string): RunPlan {
  const started = toStartedTasks(task);
  const steps = started.flatMap(toOpenRunSteps).filter(step => step.stepId === stepId);
  const saves = started.flatMap(toLooplessStepSaves);
  const round = steps[0]?.group?.roundNumber;
  return {
    steps: steps.filter(step => step.group?.roundNumber === round),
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
        roundCount: readRoundCount(task, step),
        loopCount: step.loopCount,
        isLastOfStep: true,
        isLastOfTask: isNothingLeft && index === loopless.length - 1,
      },
    },
    stepTitle: step.title,
  }));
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

    const { id: routineId, name, isArchived } = entry.routine;
    const inner = { key: `${index}:${routineId}`, name, routineId };
    return isArchived ? [] : toEntryTasks(entry.routine, [...routines, inner]);
  });
}

function toOpenRunSteps({ task, entryKey, routines }: PlayedTask): RunStep[] {
  const itemIds = task.steps.map(step => step.groupId ?? step.id);
  const groupIds = [...new Set(itemIds)];
  return groupIds.flatMap(groupId => {
    const steps = task.steps.filter(step => (step.groupId ?? step.id) === groupId);
    const openSteps = steps.filter(step => step.status !== 'done');
    const [first] = steps;
    const roundCount = first === undefined ? 1 : readRoundCount(task, first);
    const rounds = Array.from({ length: roundCount }, (_, index) => index);
    return rounds.flatMap(round =>
      openSteps.flatMap(step => {
        const [group = null] = toRunGroups(task, step, round);
        const loops = toLoopsOfRound(step, round);
        return loops.map(loop => ({
          entryKey,
          routines,
          taskId: task.id,
          taskTitle: task.title,
          completionCount: task.completionCount,
          stepId: step.id,
          stepTitle: step.title,
          estimateSeconds: step.estimateSeconds,
          waitForDone: step.waitForDone,
          runsInBackground: step.runsInBackground,
          loopNumber: loop + 1,
          loopCount: step.loopCount,
          group,
        }));
      })
    );
  });
}

function toLoopsOfRound(step: Step, round: number): number[] {
  const next = toNextLoop(step);

  if (round < next.round) {
    return [];
  }

  const firstLoop = round === next.round ? next.loop : 0;
  return Array.from({ length: step.loopCount - firstLoop }, (_, index) => firstLoop + index);
}

function toRunGroups(task: Task, step: Step, round: number): RunGroup[] {
  const groups = task.groups.filter(group => group.id === step.groupId);
  return groups.map(group => ({
    id: group.id,
    name: group.name,
    roundNumber: round + 1,
    roundCount: group.loopCount,
    estimateSeconds: toGroupEstimateSeconds(task.steps, group),
  }));
}

function hasLoopsLeft(task: Task, step: Step): boolean {
  const roundCount = readRoundCount(task, step);
  return toLoopsLeft(step, roundCount) > 0;
}

function readRoundCount(task: Task, step: Step): number {
  return toRoundCount(step.groupId, task.groups);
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
