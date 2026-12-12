import type { Step, StepRequest } from '@run-my-day/core/task';

export function toStepRequests(steps: Step[]): StepRequest[] {
  return steps.map(({ id, title, estimateSeconds }) => ({ id, title, estimateSeconds }));
}
