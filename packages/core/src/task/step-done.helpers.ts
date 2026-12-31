import type { StepDoneRefusal, StepDoneResult } from './step-done.domain';
import { finishLoop } from './step-loops.helpers';
import { isLockedStatus } from './task-lock.helpers';
import { isStepDone, markStepDone, toStatusAfterSteps } from './task-progress.helpers';
import type { Step, Task } from './task.domain';
import type { MarkStepDoneRequest, RunLoop } from './task-request.domain';

export function toDoneMoment({ doneAt }: Pick<MarkStepDoneRequest, 'doneAt'>, now: string): string {
  const isEarlier = doneAt !== undefined && Date.parse(doneAt) < Date.parse(now);
  return isEarlier ? doneAt : now;
}

export function toStepDone(before: Task, request: MarkStepDoneRequest): StepDoneResult {
  const { stepId, timeSpentSeconds, run } = request;

  if (run !== undefined && run.completionCount < before.completionCount) {
    return { type: 'unchanged' };
  }

  const [refusal] = findRefusals(before, request);

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  if (run === undefined) {
    const steps = markStepDone(before.steps, before.groups, request);
    return { type: 'progress', steps, status: toStatusAfterSteps(steps, before.status) };
  }

  const steps = before.steps.map(step =>
    step.id === stepId && step.status !== 'done' ? finishRunLoop(step, run, timeSpentSeconds) : step
  );
  const status = run.isLastOfTask ? 'done' : toStatusAfterSteps(steps, before.status);
  return { type: 'progress', steps, status };
}

function findRefusals(before: Task, { stepId, run }: MarkStepDoneRequest): StepDoneRefusal[] {
  const hasStep = before.steps.some(step => step.id === stepId);
  const isTaskEnd = run?.isLastOfTask === true;
  const refusals: [boolean, StepDoneRefusal][] = [
    [!hasStep && !isTaskEnd, 'notFound'],
    [isLockedStatus(before.status), 'taskLocked'],
    [run === undefined && isStepDone(before.steps, stepId), 'alreadyDone'],
  ];
  return refusals.flatMap(([isRefused, refusal]) => (isRefused ? [refusal] : []));
}

function finishRunLoop(step: Step, run: RunLoop, timeSpentSeconds: number | null): Step {
  const { loopCount, isLastOfStep } = run;
  const finished = finishLoop({ ...step, loopCount }, run, timeSpentSeconds);
  return {
    ...finished,
    loopCount: step.loopCount,
    status: isLastOfStep ? 'done' : 'ready',
  };
}
