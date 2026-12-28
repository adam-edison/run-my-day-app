import type { StepAdder } from '../task/step-adder.domain';
import type { CaptureKind } from './capture.domain';

export function toCaptureKinds(stepAdder: StepAdder | null): CaptureKind[] {
  if (stepAdder === null) {
    return ['task', 'routine', 'block'];
  }

  if (stepAdder.place === null) {
    return ['step', 'group', 'task'];
  }

  return stepAdder.place.groupKey === null ? ['step', 'group'] : ['step'];
}
