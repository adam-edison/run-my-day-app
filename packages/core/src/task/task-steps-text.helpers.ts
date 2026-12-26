import type { Step } from './task.domain';
import type { EstimatedStep, EstimatedStepGroup } from './task-edit.domain';
import { toCountText, toTaskEstimateText } from './task-estimate.helpers';

export function toTaskStepsText(
  steps: (EstimatedStep & Pick<Step, 'status'>)[],
  groups: EstimatedStepGroup[]
): string {
  const doneCount = steps.filter(step => step.status === 'done').length;
  const isPartlyDone = doneCount > 0 && doneCount < steps.length;
  const done = isPartlyDone ? `${doneCount} of ` : '';
  return `${done}${toCountText(steps.length, 'step')}, ${toTaskEstimateText(steps, groups)}`;
}
