import type { BackgroundStepEnd, BackgroundTask } from './background-task.domain';
import { toBackgroundEndsAt } from './background-step.helpers';
import { toRunLoop } from './run-loop.helpers';
import { toRealSeconds } from './run-time.helpers';
import { toPlaceInBackground } from './step-run-place.helpers';

export function toSettledTask(task: BackgroundTask, now: number): BackgroundTask {
  let settled = task;

  while (isTimeUp(settled, now)) {
    settled = toTaskAfterStep(settled);
  }

  return settled;
}

function isTimeUp(task: BackgroundTask, now: number): boolean {
  return task.endedAt === null && toBackgroundEndsAt(task) <= now;
}

function toTaskAfterStep(task: BackgroundTask): BackgroundTask {
  const endsAt = toBackgroundEndsAt(task);
  const currentIndex = task.currentIndex + 1;
  const isNextInBackground = task.steps[currentIndex]?.runsInBackground === true;
  return {
    ...task,
    currentIndex,
    startedAt: endsAt,
    extendedMilliseconds: 0,
    extensions: [],
    endedAt: isNextInBackground ? null : endsAt,
    ends: [...task.ends, ...toStepEnds(task)],
  };
}

function toStepEnds(task: BackgroundTask): BackgroundStepEnd[] {
  const { origin, steps, currentIndex, startedAt, extensions, skippedStepIds } = task;
  const left = steps.slice(currentIndex + 1);
  const unfinishedIds = [...left.map(({ stepId }) => stepId), ...skippedStepIds];
  return steps.slice(currentIndex, currentIndex + 1).map(step => {
    const { taskId, stepId, stepTitle, estimateSeconds } = step;
    const endedAt = toBackgroundEndsAt(task);
    const realSeconds = toRealSeconds(endedAt - startedAt);
    const run = toRunLoop(step, origin.source, unfinishedIds);
    const doneAt = new Date(endedAt).toISOString();
    return {
      endedAt,
      stepRun: {
        taskId,
        stepId,
        startedAt: new Date(startedAt).toISOString(),
        estimateSeconds,
        realSeconds,
        outcome: 'done',
        pausedSeconds: 0,
        addedSeconds: toAddedSeconds(extensions),
        place: toPlaceInBackground(task, step),
      },
      extensions,
      save: {
        request: { id: taskId, stepId, timeSpentSeconds: realSeconds, doneAt, run },
        stepTitle,
      },
    };
  });
}

function toAddedSeconds(extensions: BackgroundTask['extensions']): number {
  return extensions.reduce((sum, { addedSeconds }) => sum + addedSeconds, 0);
}
