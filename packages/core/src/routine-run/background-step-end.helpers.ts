import type { BackgroundStepEnd, BackgroundTask } from './background-task.domain';
import { toBackgroundEndsAt } from './background-step.helpers';
import { toRealSeconds } from './run-time.helpers';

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
  const { steps, currentIndex, startedAt, extensions, skippedStepIds } = task;
  const left = steps.slice(currentIndex + 1);
  const unfinishedIds = [...left.map(({ stepId }) => stepId), ...skippedStepIds];
  return steps.slice(currentIndex, currentIndex + 1).map(step => {
    const { taskId, stepId, stepTitle, estimateSeconds } = step;
    const realSeconds = toRealSeconds(toBackgroundEndsAt(task) - startedAt);
    const run = {
      completionCount: step.completionCount,
      roundCount: step.group?.roundCount ?? 1,
      loopCount: step.loopCount,
      isLastOfStep: !unfinishedIds.includes(stepId),
      isLastOfTask: unfinishedIds.length === 0,
    };
    return {
      endedAt: toBackgroundEndsAt(task),
      stepRun: {
        taskId,
        stepId,
        startedAt: new Date(startedAt).toISOString(),
        estimateSeconds,
        realSeconds,
        outcome: 'done',
      },
      extensions,
      save: { request: { id: taskId, stepId, timeSpentSeconds: realSeconds, run }, stepTitle },
    };
  });
}
