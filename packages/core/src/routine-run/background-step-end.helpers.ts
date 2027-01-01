import type {
  BackgroundStepEnd,
  BackgroundStepStop,
  BackgroundStop,
  BackgroundTask,
} from './background-task.domain';
import { toBackgroundEndsAt } from './background-step.helpers';
import { isTaskFinished } from './background-task.helpers';
import { toRunLoop } from './run-loop.helpers';
import { toLaterSteps } from './run-skip.helpers';
import type { RunStep } from './run-step.domain';
import { toRealSeconds } from './run-time.helpers';
import { toPlaceInBackground } from './step-run-place.helpers';

export function toSettledTask(task: BackgroundTask, now: number): BackgroundTask {
  let settled = task;

  while (isTimeUp(settled, now)) {
    const endedAt = toBackgroundEndsAt(settled);
    settled = toTaskAfterStep(settled, { outcome: 'done', endedAt });
  }

  return settled;
}

export function toTasksEndedByHand(
  tasks: BackgroundTask[],
  stop: BackgroundStop,
  now: number
): BackgroundTask[] {
  return tasks.map(task => {
    const settled = toSettledTask(task, now);
    return task.id === stop.id ? toTaskEndedByHand(settled, stop, now) : task;
  });
}

function isTimeUp(task: BackgroundTask, now: number): boolean {
  return task.endedAt === null && toBackgroundEndsAt(task) <= now;
}

function toTaskEndedByHand(
  task: BackgroundTask,
  stop: BackgroundStop,
  now: number
): BackgroundTask {
  if (stop.type === 'backgroundTaskSkipped') {
    return isTaskFinished(task) ? task : toSkippedTask(task, now);
  }

  if (task.endedAt !== null || task.currentIndex !== stop.stepIndex) {
    return task;
  }

  const outcome = stop.type === 'backgroundDone' ? 'done' : 'skipped';
  return toTaskAfterStep(task, { outcome, endedAt: now });
}

function toTaskAfterStep(task: BackgroundTask, stop: BackgroundStepStop): BackgroundTask {
  const { steps, skippedStepIds } = task;
  const { outcome, endedAt } = stop;
  const ended = steps.slice(task.currentIndex, task.currentIndex + 1);
  const skipped = outcome === 'skipped' ? ended : [];
  const currentIndex = task.currentIndex + 1;
  const isNextInBackground = steps[currentIndex]?.runsInBackground === true;
  return {
    ...task,
    currentIndex,
    startedAt: endedAt,
    extendedMilliseconds: 0,
    extensions: [],
    endedAt: isNextInBackground ? null : endedAt,
    ends: [...task.ends, ...ended.map(step => toStepEnd(task, step, stop))],
    skippedStepIds: withStepIds(skippedStepIds, skipped),
  };
}

function toSkippedTask(task: BackgroundTask, endedAt: number): BackgroundTask {
  const stop = { outcome: 'skipped', endedAt } as const;
  const left = task.steps.slice(task.currentIndex);
  const after = toTaskAfterStep(task, stop);
  const laterEnds = toLaterSteps(left).map(step => toStepEnd(after, step, stop));
  return {
    ...after,
    currentIndex: task.steps.length,
    endedAt,
    ends: [...after.ends, ...laterEnds],
    skippedStepIds: withStepIds(after.skippedStepIds, left),
  };
}

function toStepEnd(
  task: BackgroundTask,
  step: RunStep,
  { outcome, endedAt }: BackgroundStepStop
): BackgroundStepEnd {
  const { startedAt, extensions } = task;
  const { taskId, stepId, stepTitle, estimateSeconds } = step;
  const isDone = outcome === 'done';
  const realSeconds = isDone ? toRealSeconds(endedAt - startedAt) : 0;
  const run = toLoopInBackground(task, step);
  const doneAt = new Date(endedAt).toISOString();
  const request = { id: taskId, stepId, timeSpentSeconds: realSeconds, doneAt, run };
  return {
    endedAt,
    stepRun: {
      taskId,
      stepId,
      startedAt: new Date(startedAt).toISOString(),
      estimateSeconds,
      realSeconds,
      outcome,
      pausedSeconds: 0,
      addedSeconds: toAddedSeconds(extensions),
      place: toPlaceInBackground(task, step),
      ...(isDone ? {} : { skippedAfterMilliseconds: Math.max(0, endedAt - startedAt) }),
    },
    extensions,
    ...(isDone ? { save: { request, stepTitle } } : {}),
  };
}

function toLoopInBackground(
  { origin, steps, currentIndex, skippedStepIds }: BackgroundTask,
  step: RunStep
) {
  const left = steps.slice(currentIndex + 1);
  const unfinishedIds = [...left.map(({ stepId }) => stepId), ...skippedStepIds];
  return toRunLoop(step, origin.source, unfinishedIds);
}

function withStepIds(stepIds: string[], steps: RunStep[]): string[] {
  return [...new Set([...stepIds, ...steps.map(({ stepId }) => stepId)])];
}

function toAddedSeconds(extensions: BackgroundTask['extensions']): number {
  return extensions.reduce((sum, { addedSeconds }) => sum + addedSeconds, 0);
}
