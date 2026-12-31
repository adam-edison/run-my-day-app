import type { BackgroundTask } from './background-task.domain';
import {
  isTaskFinished,
  listFirstBackgroundSteps,
  toReturnedSteps,
} from './background-task.helpers';
import type { RunStep } from './run-step.domain';
import { isStepRunOf } from './step-run-place.helpers';

export function listSkippedSteps(task: BackgroundTask): RunStep[] {
  const areSkipped = listSkippedMarks(task);
  return task.steps.filter((_, index) => areSkipped[index]);
}

export function listSkippedMarks(task: BackgroundTask): boolean[] {
  const outcomes = task.steps.map(step => {
    const end = task.ends.find(({ stepRun }) => isStepRunOf(step, stepRun));
    return end?.stepRun.outcome;
  });
  const firstSkipped = outcomes.indexOf('skipped');
  return outcomes.map((outcome, index) => {
    const isPassedOver = isTaskFinished(task) && firstSkipped !== -1 && index > firstSkipped;
    return outcome === 'skipped' || (outcome === undefined && isPassedOver);
  });
}

export function listSkippedLaterSteps(task: BackgroundTask): RunStep[] {
  const currentIndex = listFirstBackgroundSteps(task.steps).length;
  return isTaskFinished(task) ? toReturnedSteps({ ...task, currentIndex }) : [];
}
